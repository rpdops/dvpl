/**
 * Point-cloud sampler.
 *
 * Every point is generated directly from a mathematical surface or edge
 * definition: no intermediate meshes are built or disposed. Output is two
 * flat typed arrays, ready for a THREE.BufferGeometry:
 *
 *   position  vec3  rest position in metres (never mutated after build)
 *   aData     vec4  x = seed 0..1, y = intensity 0..1, z = kind, w = height 0..1
 *
 * `density` scales every spacing / per-area count, so a single model
 * definition serves every performance tier.
 */

export type V3 = readonly [number, number, number];

/** Point kinds: used by the shader for colour and by the docs. */
export const KIND = {
  EDGE: 0, // silhouettes, roof edges, slab edges
  FACADE: 1, // floor lines, piers, window frames
  SURFACE: 2, // sparse wall / roof fill
  ORNAMENT: 3, // columns, domes, drums, finials
  SITE: 4, // ground grid, ramps, lawn, boundary
  TREE: 5,
  DUST: 6,
} as const;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CloudBuilder {
  private p: number[] = [];
  private d: number[] = [];
  readonly rand: () => number;
  /** Height used to normalise aData.w (for the scan band). */
  topY = 60;

  density: number;

  constructor(density: number, seed = 1989) {
    this.density = density;
    this.rand = mulberry32(seed);
  }

  /** Run fn with density scaled by k: extra detail where the camera ends up close. */
  detail(k: number, fn: () => void) {
    const d = this.density;
    this.density = d * k;
    fn();
    this.density = d;
  }

  get count() {
    return this.p.length / 3;
  }

  point(x: number, y: number, z: number, intensity: number, kind: number) {
    this.p.push(x, y, z);
    this.d.push(this.rand(), intensity, kind, Math.min(1, Math.max(0, y / this.topY)));
  }

  /** Stratified points along a segment. `spacing` is metres at density 1. */
  line(a: V3, b: V3, spacing: number, intensity: number, kind: number, jitter = 0.05) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    const n = Math.max(1, Math.round((len / spacing) * this.density));
    const r = this.rand;
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n;
      this.point(
        a[0] + dx * t + (r() - 0.5) * jitter,
        a[1] + dy * t + (r() - 0.5) * jitter,
        a[2] + dz * t + (r() - 0.5) * jitter,
        intensity * (0.8 + r() * 0.4),
        kind,
      );
    }
  }

  /** Closed polyline. */
  loop(pts: V3[], spacing: number, intensity: number, kind: number) {
    for (let i = 0; i < pts.length; i++) {
      this.line(pts[i], pts[(i + 1) % pts.length], spacing, intensity, kind);
    }
  }

  /** Random fill of a parallelogram o + s*u + t*v. `perM2` at density 1. */
  quad(o: V3, u: V3, v: V3, perM2: number, intensity: number, kind: number) {
    const area = Math.hypot(
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    );
    const n = Math.round(area * perM2 * this.density);
    const r = this.rand;
    for (let i = 0; i < n; i++) {
      const s = r();
      const t = r();
      this.point(
        o[0] + u[0] * s + v[0] * t,
        o[1] + u[1] * s + v[1] * t,
        o[2] + u[2] * s + v[2] * t,
        intensity * (0.6 + r() * 0.5),
        kind,
      );
    }
  }

  /** Horizontal circle (ring) at height y. */
  ring(cx: number, y: number, cz: number, radius: number, spacing: number, intensity: number, kind: number, a0 = 0, a1 = Math.PI * 2) {
    const len = radius * Math.abs(a1 - a0);
    const n = Math.max(6, Math.round((len / spacing) * this.density));
    const r = this.rand;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + r()) / n) * (a1 - a0);
      this.point(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius, intensity * (0.8 + r() * 0.4), kind);
    }
  }

  /** Random fill of a horizontal disc. */
  disc(cx: number, y: number, cz: number, radius: number, perM2: number, intensity: number, kind: number) {
    const n = Math.round(Math.PI * radius * radius * perM2 * this.density);
    const r = this.rand;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * radius;
      this.point(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, intensity * (0.6 + r() * 0.5), kind);
    }
  }

  /** Vertical cylinder: rings + generator lines + sparse surface. */
  cylinder(cx: number, y0: number, cz: number, radius: number, height: number, opts: { rings: number; ribs: number; spacing: number; intensity: number; kind: number; fill?: number }) {
    const { rings, ribs, spacing, intensity, kind, fill = 0 } = opts;
    for (let i = 0; i <= rings; i++) {
      this.ring(cx, y0 + (height * i) / rings, cz, radius, spacing, i === 0 || i === rings ? intensity : intensity * 0.7, kind);
    }
    for (let i = 0; i < ribs; i++) {
      const a = (i / ribs) * Math.PI * 2;
      const x = cx + Math.cos(a) * radius;
      const z = cz + Math.sin(a) * radius;
      this.line([x, y0, z], [x, y0 + height, z], spacing, intensity * 0.75, kind);
    }
    if (fill > 0) {
      const n = Math.round(2 * Math.PI * radius * height * fill * this.density);
      const r = this.rand;
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        this.point(cx + Math.cos(a) * radius, y0 + r() * height, cz + Math.sin(a) * radius, intensity * 0.45, KIND.SURFACE);
      }
    }
  }

  /**
   * Dome: a spherical cap of radius `radius`, rising `rise` above y0.
   * Meridian ribs + latitude rings + area-uniform fill.
   */
  dome(cx: number, y0: number, cz: number, radius: number, opts: { ribs: number; rings: number; spacing: number; intensity: number; fill: number; rise?: number }) {
    const { ribs, rings, spacing, intensity, fill } = opts;
    const rise = opts.rise ?? radius;
    const k = rise / radius; // vertical squash (1 = hemisphere)
    // latitude rings
    for (let i = 0; i < rings; i++) {
      const phi = (i / rings) * (Math.PI / 2);
      this.ring(cx, y0 + Math.sin(phi) * radius * k, cz, Math.cos(phi) * radius, spacing, intensity * (i === 0 ? 1 : 0.75), KIND.ORNAMENT);
    }
    // meridian ribs
    const r = this.rand;
    for (let j = 0; j < ribs; j++) {
      const a = (j / ribs) * Math.PI * 2;
      const n = Math.max(4, Math.round(((radius * Math.PI) / 2 / spacing) * this.density));
      for (let i = 0; i < n; i++) {
        const phi = ((i + r()) / n) * (Math.PI / 2);
        const rr = Math.cos(phi) * radius;
        this.point(cx + Math.cos(a) * rr, y0 + Math.sin(phi) * radius * k, cz + Math.sin(a) * rr, intensity * 0.8, KIND.ORNAMENT);
      }
    }
    // uniform-by-area surface fill (cap area of a hemisphere = 2πr²)
    const n = Math.round(2 * Math.PI * radius * radius * fill * this.density);
    for (let i = 0; i < n; i++) {
      const u = r(); // uniform in height => uniform in area on a sphere
      const phi = Math.asin(u);
      const a = r() * Math.PI * 2;
      const rr = Math.cos(phi) * radius;
      this.point(cx + Math.cos(a) * rr, y0 + u * radius * k, cz + Math.sin(a) * rr, intensity * 0.55, KIND.ORNAMENT);
    }
  }

  /** Organic tree: trunk + noisy ellipsoid crown. */
  tree(x: number, z: number, height: number, crown: number) {
    const r = this.rand;
    const trunkH = height * 0.4;
    this.line([x, 0, z], [x, trunkH, z], 0.5, 0.35, KIND.TREE, 0.2);
    const n = Math.round(crown * crown * 9 * this.density);
    for (let i = 0; i < n; i++) {
      // rejection-free: random direction, radius biased to the shell
      const u = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rr = crown * (0.55 + 0.45 * Math.cbrt(r()));
      this.point(
        x + Math.cos(a) * s * rr,
        trunkH + crown * 0.8 + u * rr * 0.8,
        z + Math.sin(a) * s * rr,
        0.25 + r() * 0.3,
        KIND.TREE,
      );
    }
  }

  /** Fisher–Yates shuffle so any prefix is a uniform subsample (drawRange LOD). */
  build(): { positions: Float32Array; data: Float32Array; count: number } {
    const count = this.count;
    const positions = new Float32Array(this.p);
    const data = new Float32Array(this.d);
    const r = mulberry32(42);
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      for (let k = 0; k < 3; k++) {
        const t = positions[i * 3 + k];
        positions[i * 3 + k] = positions[j * 3 + k];
        positions[j * 3 + k] = t;
      }
      for (let k = 0; k < 4; k++) {
        const t = data[i * 4 + k];
        data[i * 4 + k] = data[j * 4 + k];
        data[j * 4 + k] = t;
      }
    }
    return { positions, data, count };
  }
}
