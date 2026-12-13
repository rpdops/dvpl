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

export function buildVidhanSabha(density: number) {
  const b = new CloudBuilder(density);
  b.topY = 58;

  /* ── WING B: central block ───────────────────────────────────────── */
  block(b, -55, 55, -50, 30, 0, STOREY * 5, { floors: 5, bay: 5.5 });

  // raised entrance terrace (the forecourt ramps arrive here)
  block(b, -36, 36, 30, 46, 0, 5, { floors: 1, bay: 6, windows: false, parapet: 1.1, skip: ["back"] });
  // giant order: eight columns over two storeys
  colonnade(b, -26, 26, 43.5, 5, 19, 8, 1.05);
  // portico roof slab
  b.loop([[-30, 19, 30], [30, 19, 30], [30, 19, 46], [-30, 19, 46]], 0.4, 1, KIND.EDGE);
  b.loop([[-30, 21, 30], [30, 21, 30], [30, 21, 46], [-30, 21, 46]], 0.4, 1, KIND.EDGE);
  b.quad([-30, 21, 30], [60, 0, 0], [0, 0, 16], 0.05, 0.35, KIND.SURFACE);
  b.quad([-30, 19, 46], [60, 0, 0], [0, 2, 0], 0.35, 0.6, KIND.FACADE);

  // stepped crown + great dome over the Central Hall
  const domeTop = domedTower(b, 0, -11, STOREY * 5, [[68, 50, 4.5], [48, 34, 3.5]], 12, 8, 12);
  // lantern + flag mast
  b.cylinder(0, domeTop, -11, 1.6, 2.4, { rings: 2, ribs: 8, spacing: 0.25, intensity: 1, kind: KIND.ORNAMENT });
  b.line([0, domeTop + 2.4, -11], [0, domeTop + 9, -11], 0.18, 1, KIND.EDGE, 0.01);

  // corner towers of the central block
  for (const s of [-1, 1]) domedTower(b, s * 44, 16, STOREY * 5, [[16, 16, 5], [11, 11, 3]], 4.2, 3.4, 4.2);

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
  // survey grid
  for (let x = -300; x <= 300; x += 20) b.line([x, 0, -180], [x, 0, 200], 2.2, x === 0 ? 0.32 : 0.16, KIND.SITE, 0.02);
  for (let z = -180; z <= 200; z += 20) b.line([-300, 0, z], [300, 0, z], 2.2, 0.16, KIND.SITE, 0.02);
  // ground scatter
  b.quad([-320, 0, -200], [640, 0, 0], [0, 0, 410], 0.006, 0.16, KIND.SITE);

  // forecourt lawn and the curved ramps that climb to the entrance terrace
  const LZ = 104;
  const R = 58;
  b.ring(0, 0.05, LZ, 50, 0.6, 0.4, KIND.SITE);
  b.disc(0, 0.05, LZ, 50, 0.05, 0.22, KIND.SITE);
  for (const s of [-1, 1]) {
    const t0 = 0.34;
    const t1 = Math.PI * 0.97;
    const steps = Math.round(180 * density) + 20;
    for (let i = 0; i < steps; i++) {
      const t = t0 + ((i + b.rand()) / steps) * (t1 - t0);
      const h = 5 * (1 - (t - t0) / (t1 - t0));
      for (const rr of [R - 4, R + 4]) {
        const x = s * Math.sin(t) * rr;
        const z = LZ - Math.cos(t) * rr;
        b.point(x, h, z, 0.9, KIND.SITE);
        b.point(x, h + 1.1, z, 0.7, KIND.SITE);
        if (rr > R && b.rand() < h / 5) b.point(x, b.rand() * h, z, 0.35, KIND.SITE);
      }
    }
  }

  // boundary wall with piers and central gate
  b.line([-260, 1.8, 178], [260, 1.8, 178], 0.7, 0.4, KIND.SITE);
  for (let x = -260; x <= 260; x += 13) b.line([x, 0, 178], [x, x === 0 ? 0 : 2.4, 178], 0.3, 0.5, KIND.SITE);
  for (const x of [-9, 9]) b.line([x, 0, 178], [x, 6, 178], 0.2, 0.8, KIND.SITE);

  // trees
  for (let x = -240; x <= 240; x += 26) if (Math.abs(x) > 40) b.tree(x + (b.rand() - 0.5) * 8, 166 + (b.rand() - 0.5) * 6, 10, 4.2 + b.rand() * 1.6);
  for (const s of [-1, 1]) for (let z = -100; z <= 120; z += 30) b.tree(s * (232 + b.rand() * 20), z, 11, 4.5 + b.rand() * 2);

  // atmospheric dust above the model
  const dustN = Math.round(700 * density);
  for (let i = 0; i < dustN; i++) {
    b.point((b.rand() - 0.5) * 520, 4 + b.rand() * 80, -130 + b.rand() * 260, 0.1 + b.rand() * 0.15, KIND.DUST);
  }

  const anchors: ModelAnchors = {
    wingA: [-150, 46, 4],
    wingB: [0, domeTop + 16, -11],
    wingC: [150, 46, 4],
  };

  return { ...b.build(), anchors };
}

/** Overall extents, used by the camera to frame the model. */
export const MODEL_BOUNDS = {
  plan: { width: 420, depth: 300, centerZ: 10 },
  elevation: { width: 420, height: 62 },
};
