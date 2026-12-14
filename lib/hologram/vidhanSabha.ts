/**
 * Procedural model of the new Chhattisgarh Vidhan Sabha, Nava Raipur.
 *
 * Architectural approximation, NOT a survey. Sources and limits are in
 * docs/vidhan-sabha-model.md. In short:
 *  - Front elevation, dome count and placement, portico column counts,
 *    storey counts and the curved forecourt ramp are read from photographs
 *    (DVPL gallery "nvs.webp"; Wikimedia Commons, Wikiuser829, 29 Oct 2025).
 *  - Three wings (A secretariat, B chamber + Central Hall, C ministers) are
 *    from official/press descriptions.
 *  - Plan depth, courtyards and the rear chamber volume are INFERRED: no
 *    published roof plan was found.
 *
 * Units: metres. +x = east-west along the façade, +z = towards the forecourt
 * (front), +y = up. Symmetric about x = 0.
 */

import { CloudBuilder, KIND, type V3 } from "./sampler";

const STOREY = 4.2;

type Side = "front" | "back" | "left" | "right";

interface BlockOpts {
  floors: number;
  bay: number;
  windows?: boolean;
  parapet?: number;
  skip?: Side[];
  roofFill?: number;
}

function facade(b: CloudBuilder, o: V3, u: V3, width: number, height: number, floors: number, bay: number, windows: boolean) {
  const at = (s: number, y: number): V3 => [o[0] + u[0] * s, o[1] + y, o[2] + u[2] * s];
  const fh = height / floors;

  // floor slab lines
  for (let k = 0; k <= floors; k++) {
    const y = k * fh;
    const edge = k === 0 || k === floors;
    b.line(at(0, y), at(width, y), edge ? 0.5 : 0.85, edge ? 1 : 0.62, edge ? KIND.EDGE : KIND.FACADE);
  }
  // structural piers
  const bays = Math.max(1, Math.round(width / bay));
  const bw = width / bays;
  for (let j = 0; j <= bays; j++) {
    const edge = j === 0 || j === bays;
    b.line(at(j * bw, 0), at(j * bw, height), edge ? 0.5 : 1.1, edge ? 1 : 0.45, edge ? KIND.EDGE : KIND.FACADE);
  }
  // window openings
  if (windows) {
    const ww = bw * 0.44;
    const wh = fh * 0.5;
    for (let j = 0; j < bays; j++) {
      const cs = (j + 0.5) * bw;
      for (let k = 0; k < floors; k++) {
        const y0 = k * fh + fh * 0.28;
        b.loop([at(cs - ww / 2, y0), at(cs + ww / 2, y0), at(cs + ww / 2, y0 + wh), at(cs - ww / 2, y0 + wh)], 1.25, 0.5, KIND.FACADE);
      }
    }
  }
  // sparse wall surface
  b.quad(o, [u[0] * width, 0, u[2] * width], [0, height, 0], 0.025, 0.35, KIND.SURFACE);
}

/** Rectangular block with facades on its four sides and a parapeted roof. */
function block(b: CloudBuilder, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, o: BlockOpts) {
  const { floors, bay, windows = true, parapet = 1.1, skip = [], roofFill = 0.02 } = o;
  const h = y1 - y0;
  if (!skip.includes("front")) facade(b, [x0, y0, z1], [1, 0, 0], x1 - x0, h, floors, bay, windows);
  if (!skip.includes("back")) facade(b, [x0, y0, z0], [1, 0, 0], x1 - x0, h, floors, bay, windows);
  if (!skip.includes("left")) facade(b, [x0, y0, z0], [0, 0, 1], z1 - z0, h, floors, bay, windows);
  if (!skip.includes("right")) facade(b, [x1, y0, z0], [0, 0, 1], z1 - z0, h, floors, bay, windows);
  // parapet: inset outline above the roof edge
  if (parapet > 0) {
    const py = y1 + parapet;
    b.loop([[x0, py, z0], [x1, py, z0], [x1, py, z1], [x0, py, z1]], 0.5, 0.75, KIND.EDGE);
  }
  b.quad([x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], roofFill, 0.3, KIND.SURFACE);
}

/** A row of round columns with an entablature line above. */
function colonnade(b: CloudBuilder, xa: number, xb: number, z: number, y0: number, y1: number, n: number, radius: number) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (xa + xb) / 2 : xa + ((xb - xa) * i) / (n - 1);
    b.cylinder(x, y0, z, radius, y1 - y0, { rings: 3, ribs: 10, spacing: 0.32, intensity: 0.95, kind: KIND.ORNAMENT });
    // base + capital
    b.ring(x, y0 + 0.4, z, radius * 1.35, 0.3, 0.8, KIND.ORNAMENT);
    b.ring(x, y1 - 0.4, z, radius * 1.35, 0.3, 0.8, KIND.ORNAMENT);
  }
}

/** Stepped crown with drum and dome: the signature element of the building. */
function domedTower(b: CloudBuilder, cx: number, cz: number, y0: number, tiers: Array<[number, number, number]>, drumR: number, drumH: number, domeR: number) {
  let y = y0;
  for (const [w, d, h] of tiers) {
    block(b, cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, y, y + h, { floors: 1, bay: 3.2, parapet: 0.6, roofFill: 0.03 });
    y += h;
  }
  // drum with pilasters + cornice
  b.cylinder(cx, y, cz, drumR, drumH, { rings: 4, ribs: Math.round(drumR * 5), spacing: 0.32, intensity: 0.9, kind: KIND.ORNAMENT, fill: 0.08 });
  b.ring(cx, y + drumH, cz, drumR * 1.12, 0.3, 1, KIND.EDGE);
  // dome + finial
  b.dome(cx, y + drumH, cz, domeR, { ribs: Math.round(domeR * 2.4), rings: 6, spacing: 0.34, intensity: 0.95, fill: 0.16 });
  const top = y + drumH + domeR;
  b.line([cx, top, cz], [cx, top + domeR * 0.35, cz], 0.2, 1, KIND.ORNAMENT, 0.02);
  return top;
}

export interface ModelAnchors {
  [key: string]: V3;
}

/* ── main gate ─────────────────────────────────────────────────────────
 * INFERRED: no photograph of the gate was found. A pair of tall piers with
 * caps, iron gate leaves standing open, and lower piers for the side gates:
 * enough to frame the last shot of the flight. */
const GATE_Z = 178;

function box(b: CloudBuilder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, fill: number, intensity: number, kind: number) {
  const bottom: V3[] = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
  const top: V3[] = bottom.map(([x, , z]) => [x, y1, z] as V3);
  b.loop(bottom, 0.16, intensity, kind);
  b.loop(top, 0.16, intensity, kind);
  for (let i = 0; i < 4; i++) b.line(bottom[i], top[i], 0.16, intensity, kind);
  if (fill > 0) {
    const h = y1 - y0;
    b.quad([x0, y0, z1], [x1 - x0, 0, 0], [0, h, 0], fill, intensity * 0.5, KIND.SURFACE);
    b.quad([x0, y0, z0], [0, 0, z1 - z0], [0, h, 0], fill, intensity * 0.5, KIND.SURFACE);
    b.quad([x1, y0, z0], [0, 0, z1 - z0], [0, h, 0], fill, intensity * 0.5, KIND.SURFACE);
    b.quad([x0, y1, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], fill, intensity * 0.5, KIND.SURFACE);
  }
}

function gate(b: CloudBuilder) {
  const Z = GATE_Z;
  for (const s of [-1, 1]) {
    // main pier, cap and finial
    box(b, s * 7.2, s * 8.8, 0, 7, Z - 0.8, Z + 0.8, 26, 0.7, KIND.EDGE);
    // stone courses
    for (let y = 0.7; y < 7; y += 0.7) b.loop([[s * 7.2, y, Z + 0.8], [s * 8.8, y, Z + 0.8], [s * 8.8, y, Z - 0.8], [s * 7.2, y, Z - 0.8]], 0.18, 0.4, KIND.FACADE);
    box(b, s * 6.9, s * 9.1, 7, 7.5, Z - 1.1, Z + 1.1, 24, 0.75, KIND.EDGE);
    b.cylinder(s * 8, 7.5, Z, 0.35, 1.1, { rings: 3, ribs: 6, spacing: 0.1, intensity: 0.9, kind: KIND.ORNAMENT });
    b.dome(s * 8, 8.6, Z, 0.35, { ribs: 6, rings: 3, spacing: 0.08, intensity: 0.9, fill: 40, rise: 0.5 });
    // side pier and the short wall to the pedestrian gate
    box(b, s * 12.4, s * 13.6, 0, 4.6, Z - 0.6, Z + 0.6, 16, 0.65, KIND.EDGE);
    box(b, s * 12.2, s * 13.8, 4.6, 5, Z - 0.8, Z + 0.8, 10, 0.7, KIND.EDGE);
    // gate leaf, hinged at the pier, swung 70° open into the site
    const hinge: V3 = [s * 7.2, 0, Z];
    const a = (70 * Math.PI) / 180;
    const L = 7.2;
    const dir: V3 = [-s * Math.cos(a), 0, -Math.sin(a)];
    const at = (t: number, y: number): V3 => [hinge[0] + dir[0] * L * t, y, hinge[2] + dir[2] * L * t];
    for (const y of [0.3, 1.2, 3.2]) b.line(at(0, y), at(1, y), 0.12, 0.65, KIND.FACADE);
    const bars = 22;
    for (let i = 0; i <= bars; i++) {
      const t = i / bars;
      const top = 3.2 + 0.5 * Math.sin(Math.PI * t); // gentle arch along the leaf
      b.line(at(t, 0.3), at(t, top), 0.22, i === 0 || i === bars ? 0.7 : 0.45, KIND.FACADE);
    }
  }
  // paving through the gate to the statue garden
  for (const x of [-3.2, 3.2]) b.line([x, 0.04, 158], [x, 0.04, Z + 4], 0.5, 0.45, KIND.SITE);
}

/* ── statue garden ─────────────────────────────────────────────────────
 * A bronze statue of Atal Bihari Vajpayee, unveiled at the inauguration on
 * 1 November 2025, stands in landscaped gardens at the complex (press
 * reports; DVPL reference photo). Its exact position on the site is not
 * published: placing it on the main axis inside the gate is INFERRED. The
 * figure is a simplified standing form in kurta, jacket and dhoti, with the
 * marigold garland as the brightest line, on a stone pedestal ringed with
 * flowers. No likeness is attempted. */
const STATUE_Z = 148;

// standing figure, 1.8 m tall reference: [height fraction, half-width, half-depth]
const FIGURE: [number, number, number][] = [
  [0.0, 0.22, 0.17],
  [0.1, 0.21, 0.16],
  [0.3, 0.2, 0.15],
  [0.44, 0.22, 0.17],
  [0.5, 0.23, 0.19],
  [0.6, 0.24, 0.21],
  [0.7, 0.23, 0.17],
  [0.77, 0.23, 0.14],
  [0.8, 0.14, 0.11],
  [0.82, 0.055, 0.055],
  [0.85, 0.07, 0.08],
  [0.91, 0.08, 0.095],
  [0.96, 0.075, 0.085],
  [0.99, 0.045, 0.05],
  [1.0, 0.0, 0.0],
];

const profile = (h: number) => {
  for (let i = 1; i < FIGURE.length; i++) {
    const [h1, x1, z1] = FIGURE[i];
    if (h <= h1) {
      const [h0, x0, z0] = FIGURE[i - 1];
      const t = (h - h0) / (h1 - h0 || 1);
      return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    }
  }
  return [0, 0];
};

function tube(b: CloudBuilder, a: V3, c: V3, r: number, perM: number, intensity: number, kind: number) {
  const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const n = Math.max(3, Math.round(len * perM * b.density));
  for (let i = 0; i < n; i++) {
    const t = b.rand();
    const ang = b.rand() * Math.PI * 2;
    // offset in the plane roughly perpendicular to a mostly vertical axis
    b.point(a[0] + d[0] * t + Math.cos(ang) * r, a[1] + d[1] * t, a[2] + d[2] * t + Math.sin(ang) * r, intensity * (0.8 + b.rand() * 0.4), kind);
  }
}

function statueGarden(b: CloudBuilder) {
  const cz = STATUE_Z;
  // plaza and flower bed
  b.ring(0, 0.05, cz, 10, 0.35, 0.55, KIND.SITE);
  b.ring(0, 0.05, cz, 9.4, 0.5, 0.35, KIND.SITE);
  b.disc(0, 0.04, cz, 9.4, 0.5, 0.18, KIND.SITE);
  b.ring(0, 0.25, cz, 2.9, 0.12, 0.55, KIND.TREE);
  b.disc(0, 0.3, cz, 2.9, 9, 0.35, KIND.TREE);
  // palms around the back and sides of the plaza; the front stays open to the gate
  for (const deg of [10, 170, -20, -160, -60, -120]) {
    const a = (deg * Math.PI) / 180;
    b.tree(Math.cos(a) * 7.5, cz + Math.sin(a) * 7.5, 4.5, 1.4);
  }

  // plinth, pedestal (inscribed panels on the front), cap
  box(b, -1.7, 1.7, 0, 0.35, cz - 1.7, cz + 1.7, 12, 0.85, KIND.EDGE);
  box(b, -1.2, 1.2, 0.35, 2.05, cz - 1.0, cz + 1.0, 28, 0.9, KIND.EDGE);
  for (const x of [-0.8, 0, 0.8]) b.loop([[x - 0.34, 0.6, cz + 1.01], [x + 0.34, 0.6, cz + 1.01], [x + 0.34, 1.8, cz + 1.01], [x - 0.34, 1.8, cz + 1.01]], 0.06, 0.55, KIND.FACADE);
  box(b, -1.35, 1.35, 2.05, 2.2, cz - 1.15, cz + 1.15, 16, 1, KIND.EDGE);
  // flowers heaped along the top of the pedestal
  for (let i = 0, n = Math.round(600 * b.density); i < n; i++) {
    const x = (b.rand() - 0.5) * 2.5;
    const z = cz + 0.75 + b.rand() * 0.4;
    b.point(x, 2.22 + b.rand() * b.rand() * 0.35, z, 0.5 + b.rand() * 0.5, KIND.TREE);
  }

  // figure: 2.7 m (larger than life), facing the gate (+z)
  const Y = 2.2;
  const H = 2.7;
  const k = H / 1.8;
  const zc = (h: number) => cz + (h > 0.45 && h < 0.7 ? 0.035 * Math.sin(((h - 0.45) / 0.25) * Math.PI) : 0) * k;
  // surface: area-weighted by girth
  for (let i = 0, n = Math.round(3000 * b.density); i < n; i++) {
    let h = b.rand();
    let [rx, rz] = profile(h);
    if (b.rand() > (rx + rz) / 0.45) {
      h = b.rand();
      [rx, rz] = profile(h);
    }
    const a = b.rand() * Math.PI * 2;
    const front = Math.sin(a) > 0 ? 1 : 0.8; // the lit face reads a touch brighter
    b.point(Math.cos(a) * rx * k, Y + h * H, zc(h) + Math.sin(a) * rz * k, (0.3 + b.rand() * 0.25) * front, KIND.SURFACE);
  }
  // contour rings: dhoti hem, kurta hem, jacket hem, shoulders, neck, head
  for (const h of [0.004, 0.44, 0.5, 0.77, 0.82, 0.91]) {
    const [rx, rz] = profile(h);
    const n = Math.round(((rx + rz) * Math.PI * k * 220) * b.density) + 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + b.rand()) / n) * Math.PI * 2;
      b.point(Math.cos(a) * rx * k, Y + h * H, zc(h) + Math.sin(a) * rz * k, 0.95, KIND.EDGE);
    }
  }
  // side silhouettes and the jacket's button line
  for (let i = 0, n = Math.round(600 * b.density); i < n; i++) {
    const h = b.rand() * 0.8;
    const [rx, rz] = profile(h);
    if (i % 3 === 2) {
      if (h > 0.5 && h < 0.77) b.point(0, Y + h * H, zc(h) + rz * k + 0.01, 0.9, KIND.EDGE);
    } else b.point((i % 3 ? 1 : -1) * rx * k, Y + h * H, zc(h), 0.9, KIND.EDGE);
  }
  // arms hanging at the sides: shoulder → elbow → hand
  for (const s of [-1, 1]) {
    const sh: V3 = [s * 0.25 * k, Y + 0.76 * H, cz];
    const el: V3 = [s * 0.285 * k, Y + 0.58 * H, cz + 0.03 * k];
    const ha: V3 = [s * 0.28 * k, Y + 0.45 * H, cz + 0.07 * k];
    tube(b, sh, el, 0.055 * k, 300, 0.6, KIND.ORNAMENT);
    tube(b, el, ha, 0.045 * k, 300, 0.6, KIND.ORNAMENT);
    b.disc(ha[0], ha[1] - 0.04, ha[2], 0.05 * k, 9000, 0.8, KIND.ORNAMENT);
  }
  // the garland: two strands from the neck down to the waist, joined in a loop
  const strand = (s: number) => (t: number): V3 => {
    const h = 0.8 - 0.34 * t;
    const [, rz] = profile(h);
    return [s * (0.1 - 0.05 * t) * k, Y + h * H, zc(h) + rz * k + 0.05];
  };
  for (const s of [-1, 1]) {
    const f = strand(s);
    for (let i = 0, n = Math.round(1000 * b.density); i < n; i++) {
      const [x, y, z] = f(b.rand());
      const a = b.rand() * Math.PI * 2;
      b.point(x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, z + Math.abs(Math.sin(a)) * 0.04, 1, KIND.ORNAMENT);
    }
  }
}

export function buildVidhanSabha(density: number) {
  const b = new CloudBuilder(density);
  b.topY = 58;

  /* ── WING B: central block ───────────────────────────────────────── */
  // The camera's last frame is a close, low view of this block, so it is
  // sampled at higher density than the wings.
  let domeTop = 0;
  b.detail(1.7, () => {
    block(b, -55, 55, -50, 30, 0, STOREY * 5, { floors: 5, bay: 5.5, skip: ["front"] });
    // front face either side of the towers (the portico covers the middle)
    for (const s of [-1, 1]) {
      const x0 = s > 0 ? 29 : -55;
      facade(b, [x0, 0, 30], [1, 0, 0], 26, STOREY * 5, 5, 5.2, true);
    }
    facade(b, [-17, 5, 30], [1, 0, 0], 34, STOREY * 5 - 5, 4, 5.6, true);

    // raised entrance terrace: a long retaining wall across the front with a
    // balustrade; the forecourt drive climbs to it (photos: PTI, Oneindia)
    block(b, -62, 62, 30, 54, 0, 5, { floors: 1, bay: 4.5, windows: false, parapet: 0, skip: ["back"] });
    b.line([-62, 6.1, 54], [62, 6.1, 54], 0.32, 0.9, KIND.EDGE);
    for (let x = -62; x <= 62; x += 2.4) b.line([x, 5, 54], [x, 6.1, 54], 0.3, 0.45, KIND.FACADE);

    // towers flanking the portico, G+5, flat parapet tops
    for (const s of [-1, 1]) {
      const [x0, x1] = s > 0 ? [17, 29] : [-29, -17];
      block(b, x0, x1, 22, 40, 5, 28, { floors: 5, bay: 4, parapet: 1.2, roofFill: 0.05 });
      block(b, x0 + 2, x1 - 2, 24, 38, 28, 31, { floors: 1, bay: 4, windows: false, parapet: 0.6 });
    }

    // giant order: six columns across the front plus two returns each side
    colonnade(b, -14.5, 14.5, 49, 5, 23, 6, 1.15);
    for (const s of [-1, 1]) {
      colonnade(b, s * 14.5, s * 14.5, 42.5, 5, 23, 1, 1.15);
      colonnade(b, s * 14.5, s * 14.5, 36, 5, 23, 1, 1.15);
    }
    // deep entablature + cornice over the portico
    for (const y of [23, 24.4, 26.6]) b.loop([[-17.5, y, 31], [17.5, y, 31], [17.5, y, 51], [-17.5, y, 51]], 0.3, 1, KIND.EDGE);
    b.quad([-17.5, 23, 51], [35, 0, 0], [0, 3.6, 0], 0.5, 0.6, KIND.FACADE);
    b.quad([-17.5, 26.6, 31], [35, 0, 0], [0, 0, 20], 0.05, 0.35, KIND.SURFACE);
    // the entrance doors behind the columns
    for (let x = -10; x <= 10; x += 5) b.loop([[x - 1.4, 5, 30.2], [x + 1.4, 5, 30.2], [x + 1.4, 11, 30.2], [x - 1.4, 11, 30.2]], 0.35, 0.7, KIND.FACADE);

    // stepped base, low drum and great dome over the Central Hall, set just
    // behind the portico as in the front photographs
    domeTop = domedTower(b, 0, -4, STOREY * 5, [[60, 46, 4], [42, 32, 3]], 13, 5, 13);
    // lantern + flag mast
    b.cylinder(0, domeTop, -4, 1.6, 2.4, { rings: 2, ribs: 8, spacing: 0.25, intensity: 1, kind: KIND.ORNAMENT });
    b.line([0, domeTop + 2.4, -4], [0, domeTop + 10, -4], 0.16, 1, KIND.EDGE, 0.01);

    // domed corner towers of the central block
    for (const s of [-1, 1]) domedTower(b, s * 44, 16, STOREY * 5, [[16, 16, 5], [11, 11, 3]], 4.2, 3.4, 4.2);
  });

  // main chamber volume behind the central hall (inferred), with the
  // elongated leaf-shaped skylight read from interior photographs
  block(b, -36, 36, -94, -50, 0, 18, { floors: 3, bay: 8, skip: ["front"] });
  {
    // leaf outline: half-width 7(1 - t²) along a 36 m spine, pointed at both ends
    const n = 24;
    const pts: V3[] = [];
    for (let i = 0; i <= n; i++) {
      const t = -1 + (2 * i) / n;
      pts.push([7 * (1 - t * t), 19.2, -72 + t * 18]);
    }
    for (let i = n - 1; i > 0; i--) {
      const t = -1 + (2 * i) / n;
      pts.push([-7 * (1 - t * t), 19.2, -72 + t * 18]);
    }
    b.loop(pts, 0.4, 0.9, KIND.ORNAMENT);
    b.line([0, 19.2, -90], [0, 19.2, -54], 0.4, 0.8, KIND.ORNAMENT);
  }

  /* ── WINGS A (west, -x) and C (east, +x) ───────────────────────────── */
  for (const s of [-1, 1]) {
    const X = (a: number, c: number): [number, number] => (s > 0 ? [a, c] : [-c, -a]);

    // link block
    block(b, ...X(55, 95), -20, 18, 0, STOREY * 4, { floors: 4, bay: 5, skip: [s > 0 ? "left" : "right"] });

    // mid pavilion with four-column porch and domed crown
    block(b, ...X(95, 135), -26, 24, 0, STOREY * 4, { floors: 4, bay: 5 });
    colonnade(b, s * 106, s * 124, 30.5, 0, 8.4, 4, 0.75);
    {
      const [xa, xb] = X(102, 128);
      b.loop([[xa, 8.4, 24], [xb, 8.4, 24], [xb, 8.4, 32], [xa, 8.4, 32]], 0.4, 1, KIND.EDGE);
      b.loop([[xa, 9.8, 24], [xb, 9.8, 24], [xb, 9.8, 32], [xa, 9.8, 32]], 0.45, 0.8, KIND.EDGE);
    }
    domedTower(b, s * 115, 6, STOREY * 4, [[24, 22, 4.2], [16, 14, 3]], 4.4, 3.4, 4.4);
    domedTower(b, s * 115, -17, STOREY * 4, [[10, 10, 4]], 3.2, 2.6, 3.2);

    // second link
    block(b, ...X(135, 160), -14, 16, 0, STOREY * 4, { floors: 4, bay: 5, skip: ["left", "right"] });

    // end pavilion: G+2 front with ground-floor colonnade + two domed towers
    block(b, ...X(160, 200), -12, 26, 0, STOREY * 3, { floors: 3, bay: 5 });
    colonnade(b, s * 166, s * 194, 28.5, 0, 8.4, 6, 0.7);
    {
      const [xa, xb] = X(162, 198);
      b.loop([[xa, 8.4, 26], [xb, 8.4, 26], [xb, 8.4, 31], [xa, 8.4, 31]], 0.4, 1, KIND.EDGE);
    }
    domedTower(b, s * 182, 8, STOREY * 3, [[22, 18, 4], [15, 12, 3]], 4, 3, 4);
    block(b, ...X(160, 200), -50, -12, 0, STOREY * 4, { floors: 4, bay: 5, skip: ["front"] });
    domedTower(b, s * 174, -31, STOREY * 4, [[18, 16, 4.5], [12, 10, 3]], 4.6, 3.6, 4.6);

    // courtyard ranges behind (inferred): two courtyards per wing
    block(b, ...X(60, 76), -100, -20, 0, STOREY * 4, { floors: 4, bay: 5, skip: ["front"] });
    block(b, ...X(108, 122), -100, -26, 0, STOREY * 4, { floors: 4, bay: 5, skip: ["front"] });
    block(b, ...X(184, 200), -100, -50, 0, STOREY * 4, { floors: 4, bay: 5, skip: ["front"] });
    block(b, ...X(60, 200), -116, -100, 0, STOREY * 4, { floors: 4, bay: 5 });
  }

  /* ── SITE ─────────────────────────────────────────────────────────── */
  // Ground: no survey grid (it read as a tabletop). Instead a ground scatter
  // that thins with distance out to the horizon, so the building sits in a
  // landscape at true scale.
  b.quad([-240, 0, -150], [480, 0, 0], [0, 0, 360], 0.006, 0.14, KIND.SITE);
  {
    const n = Math.round(9000 * b.density);
    for (let i = 0; i < n; i++) {
      const a = b.rand() * Math.PI * 2;
      const r = 240 + Math.pow(b.rand(), 1.6) * 900;
      b.point(Math.cos(a) * r * 1.2, 0, 20 + Math.sin(a) * r, 0.1 + b.rand() * 0.1, KIND.SITE);
    }
  }

  // forecourt: an elliptical lawn wrapped by the curved drive that climbs
  // from the ground to the entrance terrace (Wikimedia Commons view)
  const LZ = 54;
  {
    const steps = Math.round(260 * b.density) + 24;
    for (let i = 0; i < steps; i++) {
      const a = Math.PI * (i + b.rand()) / steps;
      // lawn edge
      b.point(Math.cos(a) * 112, 0.05, LZ + Math.sin(a) * 72, 0.45, KIND.SITE);
    }
    b.disc(0, 0.05, LZ + 36, 60, 0.03, 0.2, KIND.SITE);
    for (const s of [-1, 1]) {
      for (let i = 0; i < steps; i++) {
        const t = (i + b.rand()) / steps; // 0 at the terrace, 1 at the ground
        const a = (t * Math.PI) / 2;
        const h = 5 * (1 - t);
        for (const off of [-4.5, 4.5]) {
          const x = s * (62 + off + 50 * Math.sin(a));
          const z = LZ + (1 - Math.cos(a)) * 74 + off * 0.2;
          b.point(x, h, z, 0.9, KIND.SITE);
          b.point(x, h + 1.1, z, 0.7, KIND.SITE);
          if (off > 0 && b.rand() < h / 5) b.point(x, b.rand() * h, z, 0.35, KIND.SITE);
        }
      }
    }
  }

  // boundary wall with piers, broken by the main gate (where the flight ends)
  for (const s of [-1, 1]) {
    b.line([s * 13.6, 1.8, GATE_Z], [s * 260, 1.8, GATE_Z], 0.7, 0.45, KIND.SITE);
    for (let x = 26; x <= 260; x += 13) b.line([s * x, 0, GATE_Z], [s * x, 2.4, GATE_Z], 0.3, 0.5, KIND.SITE);
  }
  b.detail(3, () => gate(b));

  // the statue garden on the axis between the gate and the forecourt lawn
  b.detail(1.4, () => statueGarden(b));

  // the arterial road in front of the site, with a planted median
  for (const z of [196, 210, 214, 228]) b.line([-900, 0.02, z], [900, 0.02, z], z === 210 || z === 214 ? 1.6 : 1.1, 0.32, KIND.SITE, 0.1);
  for (let x = -880; x <= 880; x += 18) b.line([x, 0.02, 203], [x + 7, 0.02, 203], 0.9, 0.28, KIND.SITE);
  for (let x = -880; x <= 880; x += 18) b.line([x, 0.02, 221], [x + 7, 0.02, 221], 0.9, 0.28, KIND.SITE);
  // street lights along the road
  for (let x = -420; x <= 420; x += 42) b.line([x, 0, 212], [x, 11, 212], 0.4, 0.4, KIND.SITE, 0.02);

  // trees: an avenue inside the wall, groves at the sides, a far tree line
  for (let x = -240; x <= 240; x += 22) if (Math.abs(x) > 70) b.tree(x + (b.rand() - 0.5) * 8, 166 + (b.rand() - 0.5) * 6, 10, 4.2 + b.rand() * 1.6);
  b.detail(0.6, () => {
    for (const s of [-1, 1]) for (let z = -120; z <= 140; z += 24) b.tree(s * (228 + b.rand() * 26), z, 11, 4.5 + b.rand() * 2);
  });
  // far tree line: sparse, it only has to read as a horizon
  b.detail(0.18, () => {
    for (let i = 0; i < 80; i++) {
      const a = Math.PI * (1.05 + b.rand() * 0.9);
      const r = 420 + b.rand() * 260;
      b.tree(Math.cos(a) * r * 1.3, 20 + Math.sin(a) * r, 12, 6 + b.rand() * 4);
    }
  });

  // atmospheric dust above the model
  const dustN = Math.round(700 * b.density);
  for (let i = 0; i < dustN; i++) {
    b.point((b.rand() - 0.5) * 520, 4 + b.rand() * 80, -130 + b.rand() * 260, 0.1 + b.rand() * 0.15, KIND.DUST);
  }

  const anchors: ModelAnchors = {
    wingA: [-150, 46, 4],
    wingB: [0, domeTop + 16, -4],
    wingC: [150, 46, 4],
    statue: [0, 5.6, STATUE_Z],
  };

  return { ...b.build(), anchors };
}
