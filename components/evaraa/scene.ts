import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { EVARAA, HOME_CODES, getHome, isSold, type HomeCode } from "./data";

/* ════════════════════════════════════════════════════════════════════
   Evaraa in 3D. Everything is built in code (no model files): the
   tower, its street, and the four furnished homes of an opened floor.
   Lighting is a low evening sun with real shadows, a sky that is also
   the reflection in the glass, lamp-lit windows that bloom at night
   and ambient occlusion on the open floor.
   The React side (Evaraa.tsx) drives it through setView / setHover* /
   setEvening / setInsets.
   ════════════════════════════════════════════════════════════════════ */

export type Mode = "tower" | "floor" | "home";
export type View = { mode: Mode; floor: number; home: HomeCode | null };

type Callbacks = {
  onHoverFloor: (f: number | null) => void;
  onPickFloor: (f: number) => void;
  onHoverHome: (h: HomeCode | null) => void;
  onPickHome: (h: HomeCode) => void;
};

/* ── dimensions (metres) ─────────────────────────────────────────── */
const F = EVARAA.floors;
const FH = 3.4;
const LOBBY = 6.8;
const W = 32;
const D = 20;
const CX = 3;
const CZ = 1.5;
const UW = W / 2 - CX;
const UD = D / 2 - CZ;
const TOP = LOBBY + F * FH;
const SLAB = 0.42;
const floorY = (f: number) => LOBBY + (f - 1) * FH;

/** quarter of the plate per home: x sign, z sign (z+ is the city side) */
const QUARTER: Record<HomeCode, [number, number]> = { A: [-1, 1], B: [-1, -1], C: [1, -1], D: [1, 1] };

type RoomKind = "living" | "master" | "bed" | "study" | "kitchen" | "bath";
type Room = { kind: RoomKind; u0: number; u1: number; v0: number; v1: number };
/* u: core (0) → end wall (1); v: corridor (0) → façade (1) */
const LAYOUT_3: Room[] = [
  { kind: "kitchen", u0: 0, u1: 0.3, v0: 0, v1: 0.42 },
  { kind: "bed", u0: 0, u1: 0.3, v0: 0.42, v1: 1 },
  { kind: "bath", u0: 0.3, u1: 0.55, v0: 0, v1: 0.4 },
  { kind: "bed", u0: 0.3, u1: 0.55, v0: 0.4, v1: 1 },
  { kind: "master", u0: 0.55, u1: 1, v0: 0, v1: 0.44 },
  { kind: "living", u0: 0.55, u1: 1, v0: 0.44, v1: 1 },
];
const LAYOUT_4: Room[] = [
  { kind: "kitchen", u0: 0, u1: 0.26, v0: 0, v1: 0.4 },
  { kind: "study", u0: 0, u1: 0.26, v0: 0.4, v1: 1 },
  { kind: "bath", u0: 0.26, u1: 0.48, v0: 0, v1: 0.4 },
  { kind: "bed", u0: 0.26, u1: 0.48, v0: 0.4, v1: 1 },
  { kind: "bed", u0: 0.48, u1: 0.73, v0: 0, v1: 0.44 },
  { kind: "master", u0: 0.73, u1: 1, v0: 0, v1: 0.44 },
  { kind: "living", u0: 0.48, u1: 1, v0: 0.44, v1: 1 },
];

/* ── helpers ─────────────────────────────────────────────────────── */
/** smootherstep: starts and lands with zero speed and zero acceleration */
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const col = (c: string) => new THREE.Color(c);

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}
function tex(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** speckle and blotches over a base colour: cheap material noise */
function grain(g: CanvasRenderingContext2D, w: number, h: number, r: () => number, amount: number, blotch = 0) {
  for (let i = 0; i < blotch; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.025 + r() * 0.04})`;
    g.beginPath();
    g.arc(r() * w, r() * h, 10 + r() * 60, 0, Math.PI * 2);
    g.fill();
  }
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * amount;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
/** scale a geometry's UVs so a tiling texture keeps its real size */
function tileUV<G extends THREE.BufferGeometry>(g: G, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/* ── textures ────────────────────────────────────────────────────── */
/** what you see through the curtain wall: one row of rooms per floor */
function interiorsTexture(cols: number, seed: number) {
  const [c, g] = canvas(2048, 1024);
  const r = rng(seed);
  const rh = c.height / F;
  const cw = c.width / cols;
  g.fillStyle = "#06080d";
  g.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < F; row++) {
    let lit = r() < 0.6;
    for (let k = 0; k < cols; k++) {
      if (k % 3 === 0) lit = r() < 0.62; // a home's run of windows shares its lights
      const x = k * cw;
      const y = c.height - (row + 1) * rh;
      if (lit) {
        const warm = 0.8 + r() * 0.2;
        const gr = g.createLinearGradient(0, y, 0, y + rh);
        gr.addColorStop(0, `rgb(255,${Math.round(228 * warm)},${Math.round(180 * warm)})`);
        gr.addColorStop(0.35, `rgb(${Math.round(240 * warm)},${Math.round(176 * warm)},${Math.round(118 * warm)})`);
        gr.addColorStop(1, `rgb(${Math.round(120 * warm)},${Math.round(78 * warm)},${Math.round(50 * warm)})`);
        g.fillStyle = gr;
        g.fillRect(x, y, cw, rh);
        g.fillStyle = "rgba(30,20,14,0.55)"; // furniture against the light
        if (r() < 0.6) g.fillRect(x + cw * (0.1 + r() * 0.4), y + rh * 0.62, cw * (0.3 + r() * 0.3), rh * 0.38);
        if (r() < 0.4) g.fillRect(x + cw * r() * 0.8, y + rh * 0.3, cw * 0.08, rh * 0.7);
        g.fillStyle = "rgba(255,246,220,0.9)"; // a ceiling light
        g.fillRect(x + cw * (0.3 + r() * 0.4), y + rh * 0.08, cw * 0.12, rh * 0.05);
      } else {
        const gr = g.createLinearGradient(0, y, 0, y + rh);
        gr.addColorStop(0, "#101622");
        gr.addColorStop(1, "#06080c");
        g.fillStyle = gr;
        g.fillRect(x, y, cw, rh);
        if (r() < 0.25) {
          g.fillStyle = "rgba(90,120,170,0.25)"; // a television's glow
          g.fillRect(x + cw * 0.3, y + rh * 0.4, cw * 0.3, rh * 0.3);
        }
      }
      if (r() < 0.5) {
        const cwid = cw * (0.15 + r() * 0.35); // curtains, drawn to different lengths
        g.fillStyle = lit ? "rgba(214,180,140,0.82)" : "rgba(40,38,40,0.9)";
        g.fillRect(r() < 0.5 ? x : x + cw - cwid, y, cwid, rh);
      }
    }
  }
  return tex(c);
}
function pavingTexture() {
  const [c, g] = canvas(512, 512);
  const r = rng(3);
  g.fillStyle = "#a59d90";
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++)
    for (let x = -1; x < 4; x++) {
      const v = 150 + r() * 30;
      g.fillStyle = `rgb(${v + 10},${v + 4},${v - 8})`;
      g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60);
    }
  grain(g, 512, 512, r, 22, 20);
  return tex(c, true);
}
function grassTexture() {
  const [c, g] = canvas(512, 512);
  const r = rng(5);
  g.fillStyle = "#3d5a2e";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(80,110,50,0.5)" : "rgba(30,48,24,0.5)";
    g.fillRect(r() * 512, r() * 512, 1.5, 3 + r() * 4);
  }
  grain(g, 512, 512, r, 20, 30);
  return tex(c, true);
}
function asphaltTexture() {
  const [c, g] = canvas(256, 256);
  const r = rng(9);
  g.fillStyle = "#2a2b2e";
  g.fillRect(0, 0, 256, 256);
  grain(g, 256, 256, r, 26, 12);
  return tex(c, true);
}
function woodTexture() {
  const [c, g] = canvas(1024, 1024);
  const r = rng(13);
  const ph = 1024 / 8;
  for (let i = 0; i < 8; i++) {
    let x = -r() * 500;
    while (x < 1024) {
      const len = 380 + r() * 420;
      const v = r();
      g.fillStyle = `rgb(${150 + v * 40},${104 + v * 30},${66 + v * 22})`;
      g.fillRect(x, i * ph, len, ph);
      g.strokeStyle = "rgba(60,36,20,0.18)";
      g.lineWidth = 1;
      for (let k = 0; k < 9; k++) {
        g.beginPath();
        const yy = i * ph + 6 + r() * (ph - 12);
        g.moveTo(x, yy);
        for (let s = 0; s <= len; s += 40) g.lineTo(x + s, yy + Math.sin(s * 0.02 + k) * 2.5);
        g.stroke();
      }
      g.fillStyle = "rgba(40,24,14,0.6)";
      g.fillRect(x, i * ph, 2, ph);
      x += len;
    }
    g.fillStyle = "rgba(40,24,14,0.5)";
    g.fillRect(0, i * ph, 1024, 2);
  }
  grain(g, 1024, 1024, r, 12);
  return tex(c, true);
}
function tileTexture() {
  const [c, g] = canvas(512, 512);
  const r = rng(17);
  g.fillStyle = "#cfcac1";
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const v = 214 + r() * 14;
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
    }
  grain(g, 512, 512, r, 10, 10);
  return tex(c, true);
}
function rugTexture() {
  const [c, g] = canvas(512, 512);
  const r = rng(19);
  g.fillStyle = "#b7a58c";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(90,70,50,0.45)";
  g.lineWidth = 10;
  g.strokeRect(30, 30, 452, 452);
  g.lineWidth = 2;
  g.strokeRect(56, 56, 400, 400);
  grain(g, 512, 512, r, 30);
  return tex(c);
}
function cityTexture() {
  const [c, g] = canvas(256, 256);
  const r = rng(7);
  g.fillStyle = "#14171e";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const p = r();
      g.fillStyle = p < 0.32 ? `rgb(255,${200 + r() * 30},${140 + r() * 30})` : p < 0.45 ? "#5c4637" : "#1b2029";
      g.fillRect(x * 32 + 5, y * 32 + 7, 22, 17);
    }
  return tex(c, true);
}
function concreteTexture() {
  const [c, g] = canvas(256, 256);
  const r = rng(29);
  g.fillStyle = "#9b958b";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) {
    g.fillStyle = "rgba(20,24,30,0.85)";
    g.fillRect(0, y * 32 + 9, 256, 14); // ribbon windows
  }
  grain(g, 256, 256, r, 18, 8);
  return tex(c, true);
}

/* ── vegetation ─────────────────────────────────────────────────────
   A crown is a few hundred small cards, each printed with a spray of
   leaves on a transparent ground. Cards sit in clumps the way a real
   canopy grows, are shaded darker toward the inside and underneath, and
   take their normals from the crown's volume so the light reads as on a
   tree rather than on flat cards. The leaves are greys: every tree is
   tinted its own green. */

/** leaves on a transparent card, in greys */
function leafTexture(seed: number, big = false) {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rng(seed);
  g.lineCap = "round";
  // twigs the leaves hang from
  for (let i = 0; i < (big ? 4 : 9); i++) {
    const a = r() * Math.PI * 2;
    g.strokeStyle = "rgb(70,62,52)";
    g.lineWidth = big ? 2.6 : 1.4;
    g.beginPath();
    g.moveTo(S / 2, S / 2);
    g.quadraticCurveTo(S / 2 + Math.cos(a + 0.4) * 50, S / 2 + Math.sin(a + 0.4) * 50, S / 2 + Math.cos(a) * S * 0.4, S / 2 + Math.sin(a) * S * 0.4);
    g.stroke();
  }
  const n = big ? 30 : 520;
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.6) * S * (big ? 0.36 : 0.44);
    const len = big ? 40 + r() * 30 : 9 + r() * 10;
    const wid = len * (big ? 0.42 : 0.32);
    const v = 150 + r() * 105;
    g.save();
    g.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d);
    g.rotate(a - Math.PI / 2 + (r() - 0.5) * 1.3);
    g.fillStyle = `rgb(${(v * 0.96) | 0},${v | 0},${(v * 0.9) | 0})`;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(wid, len * 0.42, 0, len);
    g.quadraticCurveTo(-wid, len * 0.42, 0, 0);
    g.fill();
    // one half a shade darker, and a midrib: the leaf reads as folded
    g.fillStyle = "rgba(0,0,0,0.18)";
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-wid, len * 0.42, 0, len);
    g.closePath();
    g.fill();
    if (big || len > 14) {
      g.strokeStyle = "rgba(255,255,255,0.28)";
      g.lineWidth = big ? 1.2 : 0.7;
      g.beginPath();
      g.moveTo(0, 1);
      g.lineTo(0, len * 0.9);
      g.stroke();
    }
    g.restore();
  }
  return tex(c);
}

/** bark: grey-brown with vertical fissures */
function barkTexture() {
  const [c, g] = canvas(64, 256);
  const r = rng(17);
  g.fillStyle = "#5a4c40";
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "20,14,10" : "150,138,122"},${0.25 + r() * 0.35})`;
    g.fillRect(r() * 64, r() * 256, 1 + r() * 2.5, 20 + r() * 90);
  }
  grain(g, 64, 256, r, 26);
  return tex(c, true);
}

type Clump = { x: number; y: number; z: number; rx: number; ry: number; rz: number };

function foliageGeometry(seed: number, clumps: Clump[], cards: number, size: number) {
  const r = rng(seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const colr: number[] = [];
  const idx: number[] = [];
  let top = -1e9;
  let bottom = 1e9;
  const mid = new THREE.Vector3();
  let ex = 0;
  let ey = 0;
  for (const c of clumps) {
    top = Math.max(top, c.y + c.ry);
    bottom = Math.min(bottom, c.y - c.ry);
    mid.add(new THREE.Vector3(c.x, c.y, c.z));
  }
  mid.divideScalar(clumps.length);
  for (const c of clumps) {
    ex = Math.max(ex, Math.hypot(c.x - mid.x, c.z - mid.z) + c.rx);
    ey = Math.max(ey, Math.abs(c.y - mid.y) + c.ry);
  }
  const n = new THREE.Vector3();
  const face = new THREE.Vector3();
  const t = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  const k = new THREE.Vector3();
  const v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < cards; i++) {
    const c = clumps[Math.floor(r() * clumps.length)];
    do n.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    while (n.lengthSq() > 1 || n.lengthSq() < 0.01);
    n.normalize();
    // most leaves grow on the outside of a clump
    const shell = 0.55 + 0.45 * Math.cbrt(r());
    p.set(c.x + n.x * c.rx * shell, c.y + n.y * c.ry * shell, c.z + n.z * c.rz * shell);
    face.set(n.x + (r() - 0.5) * 1.4, n.y + (r() - 0.2) * 1.4, n.z + (r() - 0.5) * 1.4).normalize();
    t.crossVectors(up, face);
    if (t.lengthSq() < 1e-4) t.set(1, 0, 0);
    t.normalize();
    b.crossVectors(face, t);
    const ang = r() * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    q.copy(t).multiplyScalar(ca).addScaledVector(b, sa);
    b.multiplyScalar(ca).addScaledVector(t, -sa);
    t.copy(q);
    const sz = size * (0.7 + r() * 0.6) * 0.5;
    const tone = 0.86 + r() * 0.28;
    const warm = (r() - 0.5) * 0.08;
    const flip = r() < 0.5;
    const base = pos.length / 3;
    for (const [su, sv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      v.copy(p).addScaledVector(t, su * sz).addScaledVector(b, sv * sz);
      pos.push(v.x, v.y, v.z);
      // light the crown as a volume, with a hint of each clump and card
      k.set((v.x - mid.x) / ex, (v.y - mid.y) / ey, (v.z - mid.z) / ex).normalize();
      q.set((v.x - c.x) / c.rx, (v.y - c.y) / c.ry, (v.z - c.z) / c.rz).normalize();
      k.multiplyScalar(0.7).addScaledVector(q, 0.45).addScaledVector(face, 0.2).addScaledVector(up, 0.12).normalize();
      nor.push(k.x, k.y, k.z);
      // darker toward the inside of the crown, and underneath
      const depth = THREE.MathUtils.clamp(Math.hypot((v.x - mid.x) / ex, (v.y - mid.y) / ey, (v.z - mid.z) / ex), 0, 1);
      const hgt = THREE.MathUtils.clamp((v.y - bottom) / (top - bottom), 0, 1);
      const ao = (0.5 + 0.5 * Math.pow(depth, 1.3)) * (0.72 + 0.28 * hgt) * tone;
      colr.push(ao * (1 + warm), ao, ao * (1 - warm));
      uv.push(flip ? (su > 0 ? 0 : 1) : su > 0 ? 1 : 0, sv > 0 ? 1 : 0);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

/** trunk, root flare and limbs reaching into the clumps */
function woodGeometry(seed: number, trunkH: number, trunkR: number, tips: THREE.Vector3[], leader = 0) {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) => {
    const dir = b.clone().sub(a);
    const L = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, 7, 1, true);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(quat.setFromUnitVectors(up, dir.normalize()));
    g.translate(a.x, a.y, a.z);
    parts.push(g);
  };
  const top = new THREE.Vector3((r() - 0.5) * 0.08, trunkH, (r() - 0.5) * 0.08);
  limb(new THREE.Vector3(0, -0.05, 0), top, trunkR, trunkR * 0.72);
  const flare = new THREE.CylinderGeometry(trunkR * 1.02, trunkR * 1.75, 0.14, 7, 1, true);
  flare.translate(0, 0.05, 0);
  parts.push(flare);
  if (leader) limb(top, new THREE.Vector3(0, leader, 0), trunkR * 0.7, trunkR * 0.15);
  for (const tip of tips) {
    const mid = top.clone().lerp(tip, 0.5).add(new THREE.Vector3((r() - 0.5) * 0.14, 0.1, (r() - 0.5) * 0.14));
    limb(top, mid, trunkR * 0.55, trunkR * 0.36);
    limb(mid, top.clone().lerp(tip, 0.95), trunkR * 0.36, trunkR * 0.12);
  }
  const m = mergeGeometries(parts)!;
  parts.forEach((g) => g.dispose());
  return m;
}

type TreeKind = "neem" | "rain" | "ashoka";

/** one tree, about 2.8 units tall at scale 1: the street scales it 2–4× */
function treeGeometry(kind: TreeKind, seed: number, cards: number, grow = 1) {
  const r = rng(seed);
  const clumps: Clump[] = [];
  if (kind === "neem") {
    // a rounded, dense crown on a short trunk
    clumps.push({ x: 0, y: 1.95, z: 0, rx: 0.62, ry: 0.5, rz: 0.62 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + r() * 0.5;
      const el = (r() - 0.35) * 1.1;
      const d = 0.55 + r() * 0.18;
      clumps.push({ x: Math.cos(a) * Math.cos(el) * d * 1.05, y: 1.95 + Math.sin(el) * d * 0.8, z: Math.sin(a) * Math.cos(el) * d * 1.05, rx: 0.4 + r() * 0.15, ry: 0.34 + r() * 0.1, rz: 0.4 + r() * 0.15 });
    }
    const tips = clumps.slice(1, 6).map((c) => new THREE.Vector3(c.x, c.y, c.z));
    return { leaves: foliageGeometry(seed, clumps, cards, 0.55 * grow), wood: woodGeometry(seed, 1.05, 0.085, tips, 2.2) };
  }
  if (kind === "rain") {
    // a wide umbrella on long, low limbs
    clumps.push({ x: 0, y: 1.9, z: 0, rx: 0.8, ry: 0.34, rz: 0.8 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r() * 0.4;
      const d = 0.85 + r() * 0.45;
      clumps.push({ x: Math.cos(a) * d, y: 1.72 + r() * 0.25 - (d - 0.85) * 0.25, z: Math.sin(a) * d * 0.95, rx: 0.48 + r() * 0.12, ry: 0.27 + r() * 0.08, rz: 0.48 + r() * 0.12 });
    }
    const tips = clumps.slice(1).filter((_, i) => i % 2 === 0).map((c) => new THREE.Vector3(c.x, c.y - 0.05, c.z));
    return { leaves: foliageGeometry(seed, clumps, Math.round(cards * 1.2), 0.6 * grow), wood: woodGeometry(seed, 0.95, 0.11, tips) };
  }
  // ashoka: a tall, narrow column of drooping leaves
  for (let i = 0; i < 9; i++) {
    const f = i / 8;
    const rad = 0.5 * Math.pow(1 - f * 0.75, 0.9);
    clumps.push({ x: (r() - 0.5) * 0.08, y: 0.55 + f * 2.75, z: (r() - 0.5) * 0.08, rx: rad, ry: 0.34, rz: rad });
  }
  return { leaves: foliageGeometry(seed, clumps, Math.round(cards * 0.85), 0.42 * grow), wood: woodGeometry(seed, 0.4, 0.06, [], 3.1) };
}

/** a small potted plant or balcony shrub, about 1 unit across */
function bushGeometry(seed: number, cards: number, size: number) {
  const r = rng(seed);
  const clumps: Clump[] = [{ x: 0, y: 0, z: 0, rx: 0.6, ry: 0.55, rz: 0.6 }];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r();
    clumps.push({ x: Math.cos(a) * 0.4, y: (r() - 0.3) * 0.5, z: Math.sin(a) * 0.4, rx: 0.4, ry: 0.38, rz: 0.4 });
  }
  return foliageGeometry(seed, clumps, cards, size);
}

/**
 * One floor's slab edge in plan (x, z): a rounded rectangle whose balcony
 * band swells and narrows round the tower, differently on every floor, the
 * way Evaraa's flowing balconies do in the renders.
 */
function slabOutline(f: number, n = 120) {
  const pts: THREE.Vector2[] = [];
  const a = W / 2 + 0.4;
  const b = D / 2 + 0.4;
  const e = 2 / 7; // squareness
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
    const z = b * Math.sign(s) * Math.pow(Math.abs(s), e);
    const swell = 1.0 + 0.85 * Math.sin(2 * t + f * 0.5) + 0.45 * Math.sin(3 * t - f * 0.33) + 0.3 * Math.sin(5 * t + f);
    const len = Math.hypot(x, z);
    const k = (len + Math.max(0.35, swell)) / len;
    pts.push(new THREE.Vector2(x * k, z * k));
  }
  return pts;
}
/** a flat plan shape (x, z) extruded upward by h */
function extrude(ring: THREE.Vector2[], h: number) {
  const shape = new THREE.Shape(ring.map((p) => new THREE.Vector2(p.x, -p.y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  return g;
}
/** a vertical strip following a plan ring, set in by `inset`, from y0 up by h (balcony glass) */
function ribbon(ring: THREE.Vector2[], inset: number, y0: number, h: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  ring.forEach((p, i) => {
    const k = 1 - inset / p.length();
    pos.push(p.x * k, y0, p.y * k, p.x * k, y0 + h, p.y * k);
    const j = (i + 1) % ring.length;
    idx.push(i * 2, j * 2, i * 2 + 1, j * 2, j * 2 + 1, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ── sky: gradient, sun, drifting cloud deck and stars ───────────── */
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;
const SKY_FRAG = /* glsl */ `
uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sunDir; uniform vec3 sunCol;
uniform vec3 cloudLit; uniform vec3 cloudDark; uniform float stars; uniform float time;
varying vec3 vDir;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * n2(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
float h3(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = mix(low, mid, smoothstep(-0.03, 0.14, y));
  c = mix(c, top, smoothstep(0.12, 0.7, y));
  float s = max(dot(d, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 5.0) * 0.5 + pow(s, 60.0) * 0.8 + smoothstep(0.9993, 0.9997, s) * 6.0);
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.08) * 0.9 + vec2(time * 0.004, time * 0.0015);
    float cl = smoothstep(0.48, 0.78, fbm(uv * 1.3));
    cl *= smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.55, 0.9, y));
    vec3 cc = mix(cloudDark, cloudLit, pow(s, 3.0) * 0.8 + 0.2);
    c = mix(c, cc, cl * 0.85);
    vec3 q = floor(d * 420.0);
    c += vec3(step(0.9978, h3(q)) * smoothstep(0.12, 0.5, y) * stars * (1.0 - cl));
  } else {
    c = mix(c, low * 0.6, smoothstep(0.0, -0.2, y));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/* evening keyframes: t = 0 is 5:15 pm, t = 1 is 6:30 pm */
const EVE = {
  top: [col("#4e78b8"), col("#2c3d74"), col("#060a1a")],
  mid: [col("#e9b48a"), col("#a8687e"), col("#161a36")],
  low: [col("#ffd7a0"), col("#f39a66"), col("#352738")],
  sun: [col("#ffd9a6"), col("#ffa476"), col("#4a2236")],
  fog: [col("#caa48c"), col("#7d5a6c"), col("#0f1228")],
  cloudLit: [col("#ffe2c0"), col("#ffae86"), col("#30304a")],
  cloudDark: [col("#9c8fa0"), col("#6c4f68"), col("#141628")],
};
function eve(key: keyof typeof EVE, t: number, out: THREE.Color) {
  const k = EVE[key];
  return t < 0.5 ? out.copy(k[0]).lerp(k[1], t / 0.5) : out.copy(k[1]).lerp(k[2], (t - 0.5) / 0.5);
}

/* ── the scene ───────────────────────────────────────────────────── */
type FloorRig = {
  f: number;
  group: THREE.Group;
  skin: THREE.Group;
  glow: THREE.Mesh;
  edge: THREE.Line;
  lift: { from: number; to: number; start: number; dur: number; now: number };
  glowNow: number;
};
type UnitRig = {
  code: HomeCode;
  hit: THREE.Mesh;
  tint: THREE.Mesh;
  outline: THREE.LineLoop;
  lights: THREE.PointLight[];
  center: THREE.Vector3;
  label: HTMLButtonElement;
  hot: number;
};
type Car = { road: number; lane: number; dir: 1 | -1; s: number; speed: number };
type Tween = { t0: THREE.Vector3; t1: THREE.Vector3; s0: THREE.Spherical; s1: THREE.Spherical; start: number; dur: number };
/** things that glow brighter as night falls */
type Glow = { std?: THREE.MeshStandardMaterial; basic?: THREE.MeshBasicMaterial; color?: THREE.Color; day: number; night: number };

const ROADS: { axis: "x" | "z"; at: number; width: number }[] = [
  { axis: "x", at: 52, width: 15 },
  { axis: "x", at: -56, width: 11 },
  { axis: "z", at: 76, width: 11 },
  { axis: "z", at: -78, width: 11 },
];

export class EvaraaScene {
  private host: HTMLElement;
  private labels: HTMLElement;
  private cb: Callbacks;
  private reduced: boolean;
  private hi: boolean;
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private gtao: GTAOPass | null = null;
  private clock = new THREE.Clock();
  private raf = 0;
  private ro: ResizeObserver;
  private trash: { dispose: () => void }[] = [];
  /** wind for the leaves: seconds, frozen under reduced motion */
  private wind = { value: 0 };
  private leafMaps?: { small: THREE.Texture; big: THREE.Texture };
  /** potted plants, shared by every home that opens */
  private plantKit?: { m: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial; g: THREE.BufferGeometry };
  private plants() {
    if (!this.plantKit) {
      const f = this.foliage(this.leaves(true), 0x5f9448, 0);
      this.plantKit = { ...f, g: this.keep(bushGeometry(31, 70, 0.75)) };
    }
    return this.plantKit;
  }

  private floors: FloorRig[] = [];
  private crown = new THREE.Group();
  private interior: THREE.Group | null = null;
  private interiorTrash: { dispose: () => void }[] = [];
  private units: UnitRig[] = [];
  private skinFade: { rig: FloorRig; mats: THREE.Material[]; start: number } | null = null;

  private sky!: THREE.ShaderMaterial;
  private skyScene = new THREE.Scene();
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private envTimer = 0;
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private glassMats: THREE.MeshStandardMaterial[] = [];
  private glows: Glow[] = [];
  private cityMat!: THREE.MeshStandardMaterial;
  private cars: Car[] = [];
  private carMeshes!: { body: THREE.InstancedMesh; cabin: THREE.InstancedMesh; head: THREE.InstancedMesh; tail: THREE.InstancedMesh };

  private view: View = { mode: "tower", floor: EVARAA.defaultFloor, home: null };
  private hoverFloor: number | null = null;
  private hoverHome: HomeCode | null = null;
  private evening = 0.55;
  private insets = { left: 0, bottom: 0 };
  private tween: Tween | null = null;
  private idleUntil = 0;
  private touring = false;
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private down: { x: number; y: number; type: string } | null = null;
  private tmp = new THREE.Vector3();
  private tmpC = new THREE.Color();
  private mm = new THREE.Matrix4();
  private q = new THREE.Quaternion();

  constructor(host: HTMLElement, labels: HTMLElement, cb: Callbacks, reduced: boolean) {
    this.host = host;
    this.labels = labels;
    this.cb = cb;
    this.reduced = reduced;
    this.hi = !window.matchMedia("(pointer: coarse)").matches && window.innerWidth >= 900;

    const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(window.devicePixelRatio, this.hi ? 2 : 1.5));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.domElement.className = "ev3-canvas";
    host.appendChild(r.domElement);
    this.renderer = r;
    this.pmrem = new THREE.PMREMGenerator(r);

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 4000);
    this.camera.position.set(90, 30, 140);
    this.scene.fog = new THREE.FogExp2(0x7d5a6c, 0.0019);

    this.buildSky();
    this.buildLights();
    this.buildGround();
    this.buildStreet();
    this.buildNeighbours();
    this.buildTower();

    // post: MSAA render → ambient occlusion (desktop, open floor only) → bloom → tone map
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (this.hi) {
      this.gtao = new GTAOPass(this.scene, this.camera, 1, 1);
      this.gtao.blendIntensity = 0.85;
      this.gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1, scale: 1 });
      this.gtao.enabled = false;
      this.composer.addPass(this.gtao);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.55, 0.92);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    const c = new OrbitControls(this.camera, r.domElement);
    c.target.set(0, TOP * 0.5, 0);
    c.enableDamping = true;
    c.dampingFactor = 0.06;
    c.enablePan = false;
    c.rotateSpeed = 0.5;
    c.zoomSpeed = 0.6;
    c.autoRotateSpeed = 0.28;
    this.controls = c;
    this.applyLimits();

    const el = r.domElement;
    el.addEventListener("pointermove", this.onMove);
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointerleave", this.onLeave);
    c.addEventListener("start", this.onInteract);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.setEvening(this.evening);
    this.frameTower(true);
    this.loop();
  }

  private std(o: THREE.MeshStandardMaterialParameters) {
    const m = new THREE.MeshStandardMaterial(o);
    this.trash.push(m);
    return m;
  }
  private keep<T extends { dispose: () => void }>(t: T) {
    this.trash.push(t);
    return t;
  }
  private leaves(big = false) {
    this.leafMaps ??= { small: this.keep(leafTexture(5)), big: this.keep(leafTexture(6, true)) };
    return big ? this.leafMaps.big : this.leafMaps.small;
  }
  /** leaf cards: cut out with alpha-to-coverage (sharp, antialiased edges),
      lit from both sides, and swaying a little in the wind */
  private foliage(map: THREE.Texture, color = 0xffffff, sway = 1) {
    const m = this.std({ map, color, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, envMapIntensity: 0.8 });
    const wind = this.wind;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = wind;
      sh.vertexShader =
        "uniform float uWind;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec2 ph = instanceMatrix[3].xz * 0.13;
          #else
            vec2 ph = vec2(0.0);
          #endif
          float sway = sin(uWind * 1.1 + ph.x + ph.y) * 0.5 + sin(uWind * 2.6 + ph.x * 2.1 + position.y * 3.0) * 0.2;
          transformed.xz += sway * ${(0.035 * sway).toFixed(4)} * max(position.y - 0.6, 0.0);
          transformed += normal * sin(uWind * 3.3 + position.x * 9.0 + position.z * 7.0 + ph.x) * ${(0.012 * sway).toFixed(4)};`,
        );
      sh.fragmentShader = sh.fragmentShader
        // the normals come from the crown's volume: keep them on both faces
        .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""))
        // keep distant crowns dense: mipmaps would otherwise thin the leaves out
        .replace(
          "#include <alphatest_fragment>",
          `#ifdef USE_MAP
            { vec2 dw = fwidth(vMapUv) * 256.0; diffuseColor.a *= 1.0 + max(0.0, log2(max(dw.x, dw.y))) * 0.6; }
          #endif
          #include <alphatest_fragment>`,
        );
    };
    const depth = this.keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide }));
    return { m, depth };
  }

  private basicGlow(color: number, day: number, night: number) {
    const m = this.keep(new THREE.MeshBasicMaterial({ color }));
    this.glows.push({ basic: m, color: new THREE.Color(color), day, night });
    return m;
  }

  /* ── build: sky, light, ground ─────────────────────────────────── */
  private buildSky() {
    this.sky = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color() },
        mid: { value: new THREE.Color() },
        low: { value: new THREE.Color() },
        sunCol: { value: new THREE.Color() },
        sunDir: { value: new THREE.Vector3(-1, 0.06, -0.35).normalize() },
        cloudLit: { value: new THREE.Color() },
        cloudDark: { value: new THREE.Color() },
        stars: { value: 0 },
        time: { value: 0 },
      },
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), this.sky);
    m.frustumCulled = false;
    m.renderOrder = -1;
    this.scene.add(m);
    // a small copy for the reflection probe
    this.skyScene.add(new THREE.Mesh(this.keep(new THREE.SphereGeometry(50, 32, 16)), this.sky));
  }

  private buildLights() {
    this.hemi = new THREE.HemisphereLight(0xffe0c0, 0x20222a, 0.6);
    this.scene.add(this.hemi);
    const s = new THREE.DirectionalLight(0xffb070, 3);
    s.castShadow = true;
    const size = this.hi ? 4096 : 2048;
    s.shadow.mapSize.set(size, size);
    const sc = s.shadow.camera;
    sc.left = -75;
    sc.right = 75;
    sc.top = 75;
    sc.bottom = -75;
    sc.near = 10;
    sc.far = 1400;
    s.shadow.bias = -0.0004;
    s.shadow.normalBias = 0.04;
    s.target.position.set(0, TOP * 0.4, 0);
    this.scene.add(s, s.target);
    this.sun = s;
  }

  private buildGround() {
    const grass = this.keep(grassTexture());
    const ground = new THREE.Mesh(this.keep(tileUV(new THREE.CircleGeometry(2200, 64), 260, 260)), this.std({ map: grass, color: 0x9aa58f, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // the site: paving round the tower, lawns, a pool
    const paving = this.keep(pavingTexture());
    const plaza = new THREE.Mesh(this.keep(tileUV(new THREE.PlaneGeometry(120, 84), 16, 11)), this.std({ map: paving, roughness: 0.85 }));
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.05;
    plaza.receiveShadow = true;
    this.scene.add(plaza);
    const lawnMat = this.std({ map: grass, roughness: 1 });
    for (const [x, z, w, d] of [
      [-42, 0, 22, 60],
      [42, -8, 22, 44],
      [0, -34, 50, 10],
    ] as const) {
      const lawn = new THREE.Mesh(this.keep(tileUV(new THREE.BoxGeometry(w, 0.3, d), w / 8, d / 8)), lawnMat);
      lawn.position.set(x, 0.15, z);
      lawn.receiveShadow = true;
      this.scene.add(lawn);
    }
    const deck = new THREE.Mesh(this.keep(new THREE.BoxGeometry(27, 0.16, 11)), this.std({ color: 0xd8cfc0, roughness: 0.7 }));
    deck.position.set(-22, 0.08, 28);
    deck.receiveShadow = true;
    const pool = new THREE.Mesh(this.keep(new THREE.BoxGeometry(24, 0.2, 8)), this.std({ color: 0x1f6f8b, roughness: 0.04, metalness: 0.2, emissive: 0x0a3a4c, emissiveIntensity: 0.6 }));
    pool.position.set(-22, 0.12, 28);
    this.scene.add(deck, pool);
  }

  private buildStreet() {
    const roadMat = this.std({ map: this.keep(asphaltTexture()), roughness: 0.92 });
    const curbMat = this.std({ color: 0xb3ada3, roughness: 0.8 });
    const lineMat = this.keep(new THREE.MeshBasicMaterial({ color: 0xbdb8ab }));
    const poles: THREE.Vector3[] = [];
    const dashes: THREE.Matrix4[] = [];
    const len = 1800;
    for (const rd of ROADS) {
      const g = rd.axis === "x" ? new THREE.PlaneGeometry(len, rd.width) : new THREE.PlaneGeometry(rd.width, len);
      this.keep(tileUV(g, rd.axis === "x" ? len / 12 : rd.width / 12, rd.axis === "x" ? rd.width / 12 : len / 12));
      const m = new THREE.Mesh(g, roadMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(rd.axis === "z" ? rd.at : 0, 0.07, rd.axis === "x" ? rd.at : 0);
      m.receiveShadow = true;
      this.scene.add(m);
      for (const side of [-1, 1]) {
        const off = rd.width / 2 + 0.2;
        const curb = new THREE.Mesh(this.keep(rd.axis === "x" ? new THREE.BoxGeometry(len, 0.22, 0.4) : new THREE.BoxGeometry(0.4, 0.22, len)), curbMat);
        curb.position.set(rd.axis === "z" ? rd.at + side * off : 0, 0.11, rd.axis === "x" ? rd.at + side * off : 0);
        curb.receiveShadow = true;
        this.scene.add(curb);
        for (let s = -880; s <= 880; s += 26) {
          const o = off + 1.2;
          const along = s + (side > 0 ? 13 : 0);
          poles.push(rd.axis === "x" ? new THREE.Vector3(along, 0, rd.at + side * o) : new THREE.Vector3(rd.at + side * o, 0, along));
        }
      }
      for (let s = -880; s <= 880; s += 9) {
        const mx = new THREE.Matrix4();
        if (rd.axis === "x") mx.compose(new THREE.Vector3(s, 0.09, rd.at), this.q, new THREE.Vector3(4, 1, 0.18));
        else mx.compose(new THREE.Vector3(rd.at, 0.09, s), this.q, new THREE.Vector3(0.18, 1, 4));
        dashes.push(mx);
      }
    }
    const dashMesh = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(1, 0.02, 1)), lineMat, dashes.length);
    dashes.forEach((m, i) => dashMesh.setMatrixAt(i, m));
    this.scene.add(dashMesh);

    // street lamps: a pole and a glowing head
    const poleMesh = new THREE.InstancedMesh(this.keep(new THREE.CylinderGeometry(0.09, 0.13, 7, 6)), this.std({ color: 0x2b2d31, metalness: 0.6, roughness: 0.4 }), poles.length);
    const headMesh = new THREE.InstancedMesh(this.keep(new THREE.SphereGeometry(0.26, 10, 8)), this.basicGlow(0xffc27a, 0.25, 2.4), poles.length);
    poles.forEach((p, i) => {
      poleMesh.setMatrixAt(i, this.mm.makeTranslation(p.x, 3.5, p.z));
      headMesh.setMatrixAt(i, this.mm.makeTranslation(p.x, 7.05, p.z));
    });
    this.scene.add(poleMesh, headMesh);

    // trees: neem, rain trees and avenue ashokas, as round Raipur; instanced
    const r = rng(11);
    type Spot = { p: THREE.Vector3; s: number; kind: TreeKind; bloom?: string };
    const spots: Spot[] = [];
    const clear = (x: number, z: number) =>
      ROADS.every((rd) => Math.abs((rd.axis === "x" ? z : x) - rd.at) > rd.width / 2 + 3) && !(Math.abs(x) < 24 && Math.abs(z) < 16);
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2;
      const d = 30 + Math.pow(r(), 0.7) * 260;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d * 0.85;
      if (!clear(x, z)) continue;
      const kind: TreeKind = r() < 0.62 ? "neem" : "rain";
      // a few in flower: jacaranda and gulmohar, as in the renders
      const bloom = kind === "rain" && r() < 0.16 ? (r() < 0.55 ? "#9a86d6" : "#e0643a") : undefined;
      spots.push({ p: new THREE.Vector3(x, 0, z), s: 2.4 + r() * 1.9, kind, bloom });
    }
    for (const rd of ROADS)
      for (let s = -300; s <= 300; s += 11)
        for (const side of [-1, 1]) {
          const o = rd.width / 2 + 4.2;
          const at = rd.axis === "x" ? new THREE.Vector3(s + (r() - 0.5) * 1.5, 0, rd.at + side * o) : new THREE.Vector3(rd.at + side * o, 0, s + (r() - 0.5) * 1.5);
          spots.push({ p: at, s: 2.5 + r() * 1.0, kind: "neem" });
        }
    for (let x = -51; x <= 51; x += 6) {
      spots.push({ p: new THREE.Vector3(x, 0, 38), s: 2.3 + r() * 0.35, kind: "ashoka" }, { p: new THREE.Vector3(x, 0, -40), s: 2.3 + r() * 0.35, kind: "ashoka" });
    }

    // near trees get the full crown and cast shadows; far ones a lighter
    // crown of fewer, larger cards, and no shadow
    const NEAR = 75;
    const kinds: TreeKind[] = ["neem", "rain", "ashoka"];
    const shapes = kinds.flatMap((kind, ki) =>
      [0, 1].flatMap((v) =>
        [true, false].map((near) => {
          const g = near ? treeGeometry(kind, 40 + ki * 7 + v, this.hi ? 120 : 70, 1.15) : treeGeometry(kind, 40 + ki * 7 + v, this.hi ? 32 : 24, 1.9);
          return { kind, v, near, leaves: this.keep(g.leaves), wood: this.keep(g.wood) };
        }),
      ),
    );
    const { m: leafMat, depth } = this.foliage(this.leaves(), 0xffffff, this.reduced ? 0 : 1);
    const ashokaMat = this.foliage(this.leaves(), 0xffffff, this.reduced ? 0 : 0.6);
    ashokaMat.m.roughness = 0.55; // glossy leaves
    const bark = this.std({ map: this.keep(barkTexture()), color: 0xb8aa9a, roughness: 0.95 });
    const greens: Record<TreeKind, [number, number, number, number]> = {
      neem: [0.23, 0.27, 0.4, 0.54],
      rain: [0.2, 0.24, 0.38, 0.55],
      ashoka: [0.27, 0.3, 0.42, 0.42],
    };
    const yAxis = new THREE.Vector3(0, 1, 0);
    const tint = new THREE.Color();
    const rot = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    spots.forEach((t, i) => ((t as Spot & { v: number }).v = i % 2));
    shapes.forEach((sh) => {
      const list = spots.filter((t) => t.kind === sh.kind && (t as Spot & { v: number }).v === sh.v && Math.hypot(t.p.x, t.p.z) < NEAR === sh.near);
      if (!list.length) return;
      const mat = sh.kind === "ashoka" ? ashokaMat : { m: leafMat, depth };
      const crowns = new THREE.InstancedMesh(sh.leaves, mat.m, list.length);
      crowns.customDepthMaterial = mat.depth;
      const wood = new THREE.InstancedMesh(sh.wood, bark, list.length);
      const [h0, h1, sat, light] = greens[sh.kind];
      list.forEach((t, i) => {
        rot.setFromAxisAngle(yAxis, r() * Math.PI * 2);
        scl.set(t.s * (0.92 + r() * 0.16), t.s * (0.9 + r() * 0.2), t.s * (0.92 + r() * 0.16));
        this.mm.compose(t.p, rot, scl);
        crowns.setMatrixAt(i, this.mm);
        wood.setMatrixAt(i, this.mm);
        if (t.bloom) tint.set(t.bloom).offsetHSL(0, 0, (r() - 0.5) * 0.06);
        else tint.setHSL(h0 + r() * (h1 - h0), sat + (r() - 0.5) * 0.12, light + (r() - 0.5) * 0.1);
        crowns.setColorAt(i, tint);
      });
      crowns.castShadow = wood.castShadow = sh.near;
      crowns.receiveShadow = wood.receiveShadow = true;
      this.scene.add(crowns, wood);
    });

    // traffic
    const carN = this.hi ? 56 : 30;
    const body = new THREE.InstancedMesh(this.keep(new RoundedBoxGeometry(4.4, 1.05, 1.86, 2, 0.32)), this.std({ roughness: 0.25, metalness: 0.7 }), carN);
    const cabin = new THREE.InstancedMesh(this.keep(new RoundedBoxGeometry(2.4, 0.62, 1.66, 2, 0.26)), this.std({ color: 0x0c1016, roughness: 0.08, metalness: 0.9 }), carN);
    const head = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.1, 0.18, 1.5)), this.basicGlow(0xfff1d6, 0.6, 3), carN);
    const tail = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.1, 0.16, 1.5)), this.basicGlow(0xff2a1a, 0.6, 2.6), carN);
    const paints = ["#e8e6e1", "#1b1c1f", "#5d6168", "#8b1e22", "#24344f", "#c9c4b8", "#2f3a33"];
    for (let i = 0; i < carN; i++) {
      body.setColorAt(i, new THREE.Color(paints[Math.floor(r() * paints.length)]));
      const road = Math.floor(r() * ROADS.length);
      const dir = r() < 0.5 ? 1 : -1;
      this.cars.push({ road, dir, lane: dir * (ROADS[road].width / 4), s: -800 + r() * 1600, speed: 9 + r() * 7 });
    }
    for (const m of [body, cabin, head, tail]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      this.scene.add(m);
    }
    body.castShadow = true;
    this.carMeshes = { body, cabin, head, tail };
  }

  private buildNeighbours() {
    const win = this.keep(cityTexture());
    this.cityMat = this.std({ color: 0xa7a097, roughness: 0.75, map: win, emissiveMap: win, emissive: 0xffffff });
    const ribbonMat = this.std({ color: 0xb8b1a6, roughness: 0.85, map: this.keep(concreteTexture()) });
    const roof = this.std({ color: 0x4a4946, roughness: 0.9 });
    const unitMat = this.std({ color: 0x8d8a84, roughness: 0.6, metalness: 0.3 });
    const r = rng(23);
    const clear = (x: number, z: number, w: number) =>
      ROADS.every((rd) => Math.abs((rd.axis === "x" ? z : x) - rd.at) > rd.width / 2 + w / 2 + 6) && Math.hypot(x, z) > 95;
    for (let i = 0; i < 180; i++) {
      const a = r() * Math.PI * 2;
      const d = 100 + Math.pow(r(), 0.8) * 800;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const w = 14 + r() * 24;
      const dd = 12 + r() * 18;
      if (!clear(x, z, Math.max(w, dd))) continue;
      const h = r() < 0.14 ? 30 + r() * 34 : 7 + r() * 17;
      const g = this.keep(tileUV(new THREE.BoxGeometry(w, h, dd), w / 9, h / 7));
      const mat = r() < 0.6 ? this.cityMat : ribbonMat;
      const m = new THREE.Mesh(g, [mat, mat, roof, roof, mat, mat]);
      m.position.set(x, h / 2, z);
      m.rotation.y = Math.round(r() * 3) * (Math.PI / 2) + (r() - 0.5) * 0.12;
      m.receiveShadow = true;
      m.castShadow = d < 260;
      const ru = new THREE.Mesh(this.keep(new THREE.BoxGeometry(w * 0.3, 1.6, dd * 0.3)), unitMat);
      ru.position.set((r() - 0.5) * w * 0.4, h / 2 + 0.8, (r() - 0.5) * dd * 0.4);
      m.add(ru);
      this.scene.add(m);
    }
  }

  /* ── build: the tower ──────────────────────────────────────────── */
  private buildTower() {
    const stone = this.std({ color: 0xe3d7c3, roughness: 0.62 });
    const stoneWarm = this.std({ color: 0xcdb99a, roughness: 0.7 });
    const bronze = this.std({ color: 0x3a2f26, roughness: 0.35, metalness: 0.85 });
    const railGlass = this.std({ color: 0xbfd6e2, transparent: true, opacity: 0.22, roughness: 0.04, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    const shrubF = this.foliage(this.leaves(), 0x86a866, 0);
    const shrub = shrubF.m;
    const shrubG = this.keep(bushGeometry(9, this.hi ? 90 : 50, 0.62));
    const glassFor = (t: THREE.Texture, k = 1) => {
      const m = this.std({ color: 0x0d1219, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: k, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.15 });
      this.glassMats.push(m);
      return m;
    };
    const glassLong = glassFor(this.keep(interiorsTexture(20, 101)));
    const glassShort = glassFor(this.keep(interiorsTexture(12, 202)));
    const lobbyGlass = glassFor(this.keep(interiorsTexture(14, 303)));

    /* lobby: a double-height glass box under a deep stone podium roof */
    const lobby = new THREE.Mesh(this.keep(new THREE.BoxGeometry(W - 3, LOBBY - 0.6, D - 3)), lobbyGlass);
    lobby.position.y = (LOBBY - 0.6) / 2;
    const podium = new THREE.Mesh(this.keep(new THREE.BoxGeometry(W + 12, 0.8, D + 10)), stone);
    podium.position.y = LOBBY - 0.4;
    podium.castShadow = podium.receiveShadow = true;
    const canopy = new THREE.Mesh(this.keep(new THREE.BoxGeometry(16, 0.45, 7)), stoneWarm);
    canopy.position.set(0, 4.6, D / 2 + 4);
    canopy.castShadow = true;
    this.scene.add(lobby, podium, canopy);
    const colG = this.keep(new THREE.BoxGeometry(1, LOBBY - 0.8, 1));
    for (const x of [-W / 2 - 3.5, -W / 4, W / 4, W / 2 + 3.5])
      for (const z of [-D / 2 - 3.2, D / 2 + 3.2]) {
        const p = new THREE.Mesh(colG, stone);
        p.position.set(x, (LOBBY - 0.8) / 2, z);
        p.castShadow = true;
        this.scene.add(p);
      }

    /* a typical floor: flowing white balcony slabs, a dark spine, glass behind */
    const h = FH - SLAB;
    const white = this.std({ color: 0xeeebe5, roughness: 0.55 });
    const spineMat = this.std({ color: 0x35373c, roughness: 0.7 });
    const mullG = this.keep(new THREE.BoxGeometry(0.07, h, 0.16));
    const mullPos: [number, number, boolean][] = [];
    for (let x = -W / 2 + 1.6; x < W / 2 - 0.1; x += 1.6) if (Math.abs(x) > 2.3) mullPos.push([x, D / 2 - 0.08, false], [x, -D / 2 + 0.08, false]);
    for (let z = -D / 2 + 1.6; z < D / 2 - 0.1; z += 1.6) mullPos.push([W / 2 - 0.08, z, true], [-W / 2 + 0.08, z, true]);
    const spineG = this.keep(new THREE.BoxGeometry(4.4, FH, D + 7.4));
    const rot90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const one = new THREE.Vector3(1, 1, 1);
    const band = (w: number, row: number) => {
      const g = this.keep(new THREE.PlaneGeometry(w, h));
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? row / F : (row - 1) / F);
      return g;
    };
    const r = rng(77);

    for (let f = 1; f <= F; f++) {
      const g = new THREE.Group();
      g.position.y = floorY(f);
      const ring = slabOutline(f);
      const slab = new THREE.Mesh(this.keep(extrude(ring, SLAB + 0.08)), white);
      slab.castShadow = slab.receiveShadow = true;
      g.add(slab);

      const skin = new THREE.Group();
      const yc = SLAB + h / 2;
      const faces: [number, number, number, number, THREE.Material, number][] = [
        [0, D / 2 - 0.18, 0, W - 0.4, glassLong, f],
        [0, -D / 2 + 0.18, Math.PI, W - 0.4, glassLong, F + 1 - f],
        [W / 2 - 0.18, 0, Math.PI / 2, D - 0.4, glassShort, f],
        [-W / 2 + 0.18, 0, -Math.PI / 2, D - 0.4, glassShort, F + 1 - f],
      ];
      for (const [x, z, ry, w, m, row] of faces) {
        const p = new THREE.Mesh(band(w, row), m);
        p.position.set(x, yc, z);
        p.rotation.y = ry;
        p.receiveShadow = true;
        skin.add(p);
      }
      const mull = new THREE.InstancedMesh(mullG, bronze, mullPos.length);
      mullPos.forEach(([x, z, turn], i) => mull.setMatrixAt(i, this.mm.compose(new THREE.Vector3(x, yc, z), turn ? rot90 : this.q, one)));
      const spine = new THREE.Mesh(spineG, spineMat);
      spine.position.y = FH / 2;
      spine.castShadow = spine.receiveShadow = true;
      const rail = new THREE.Mesh(this.keep(ribbon(ring, 0.18, SLAB + 0.08, 1.05)), railGlass);
      skin.add(mull, spine, rail);
      // planting on the deepest parts of the balconies
      const deep = ring.map((p, i) => ({ p, i, d: p.length() })).sort((a, b) => b.d - a.d);
      for (let k = 0; k < 3; k++) {
        const pick = deep[Math.floor(r() * 18)];
        const sh = new THREE.Mesh(shrubG, shrub);
        const at = pick.p.clone().multiplyScalar(1 - 0.9 / pick.d);
        if (Math.abs(at.x) < 3) continue;
        sh.scale.set(0.75, 0.5, 0.75);
        sh.position.set(at.x, SLAB + 0.5, at.y);
        sh.castShadow = true;
        sh.customDepthMaterial = shrubF.depth;
        skin.add(sh);
      }
      g.add(skin);

      const glow = new THREE.Mesh(this.keep(extrude(ring, FH - 0.05)), this.keep(new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })));
      glow.userData.floor = f;
      const edge = new THREE.LineLoop(
        this.keep(new THREE.BufferGeometry().setFromPoints(ring.map((p) => new THREE.Vector3(p.x, SLAB + 0.1, p.y)))),
        this.keep(new THREE.LineBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0, depthWrite: false })),
      );
      g.add(glow, edge);

      this.scene.add(g);
      this.floors.push({ f, group: g, skin, glow, edge, lift: { from: 0, to: 0, start: 0, dur: 1, now: 0 }, glowNow: 0 });
    }

    /* roof: a flowing canopy on slim posts with a gold-lit edge, as in the renders */
    const roofRing = slabOutline(F + 1);
    const roof = new THREE.Mesh(this.keep(extrude(roofRing, 0.6)), white);
    roof.castShadow = roof.receiveShadow = true;
    const capRing = roofRing.map((p) => p.clone().multiplyScalar(1.06));
    const cap = new THREE.Mesh(this.keep(extrude(capRing, 0.55)), white);
    cap.position.y = 5.2;
    cap.castShadow = cap.receiveShadow = true;
    const edgeCurve = new THREE.CatmullRomCurve3(capRing.map((p) => new THREE.Vector3(p.x, 5.48, p.y)), true);
    const gold = new THREE.Mesh(this.keep(new THREE.TubeGeometry(edgeCurve, 240, 0.11, 6, true)), this.basicGlow(0xffbf66, 1.1, 3.2));
    const postG = this.keep(new THREE.CylinderGeometry(0.16, 0.16, 4.6, 8));
    for (const [x, z] of [[-12, 6], [12, 6], [-12, -6], [12, -6], [0, 9], [0, -9]]) {
      const p = new THREE.Mesh(postG, bronze);
      p.position.set(x, 2.9, z);
      this.crown.add(p);
    }
    const pav = new THREE.Mesh(this.keep(new THREE.BoxGeometry(12, 3.6, 8)), lobbyGlass);
    pav.position.y = 2.4;
    const garden = new THREE.Mesh(this.keep(new THREE.BoxGeometry(8, 0.5, 5)), this.std({ color: 0x4f6b3f, roughness: 1 }));
    garden.position.set(-11, 0.85, 0);
    this.crown.add(roof, cap, gold, pav, garden);
    this.crown.position.y = TOP;
    this.scene.add(this.crown);
  }

  /* ── build: the open floor ─────────────────────────────────────── */
  private buildInterior(f: number) {
    this.clearInterior();
    const trash: { dispose: () => void }[] = [];
    const T = <X extends { dispose: () => void }>(x: X) => (trash.push(x), x);
    const std = (o: THREE.MeshStandardMaterialParameters) => T(new THREE.MeshStandardMaterial(o));
    const fabric = (color: number, sheen: number) =>
      T(new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheen) }));
    const M = {
      wall: std({ color: 0xf3efe8, roughness: 0.92 }),
      poche: std({ color: 0x15171b, roughness: 0.9 }),
      wood: std({ map: T(woodTexture()), roughness: 0.55 }),
      tile: std({ map: T(tileTexture()), roughness: 0.35 }),
      corridor: std({ color: 0xc9c2b6, roughness: 0.6 }),
      core: std({ color: 0x8f8a82, roughness: 0.9 }),
      fabric: fabric(0xe4dacb, 0xffffff),
      fabric2: fabric(0x8a5a3e, 0xffd0b0),
      fabric3: fabric(0x5c6a72, 0xd0e0ff),
      linen: std({ color: 0xf6f2ea, roughness: 1 }),
      walnut: std({ color: 0x4a3122, roughness: 0.45 }),
      oak: std({ color: 0xb08a62, roughness: 0.5 }),
      marble: std({ color: 0xece9e3, roughness: 0.18 }),
      black: std({ color: 0x1b1c1f, roughness: 0.4, metalness: 0.4 }),
      steel: std({ color: 0xb9bcc0, roughness: 0.25, metalness: 0.9 }),
      white: std({ color: 0xfafafa, roughness: 0.25 }),
      ceramic: std({ color: 0xffffff, roughness: 0.08 }),
      rug: std({ map: T(rugTexture()), roughness: 1 }),
      plant: this.plants().m,
      pot: std({ color: 0xc8b9a2, roughness: 0.8 }),
      screen: std({ color: 0x050608, roughness: 0.05, metalness: 0.6 }),
      glass: std({ color: 0xcfe3ee, transparent: true, opacity: 0.12, roughness: 0.02, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }),
      lamp: T(new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2b8).multiplyScalar(2.2) })),
    };
    const plantG = this.plants().g;
    const lampG = T(new THREE.SphereGeometry(1, 16, 12));
    const g = new THREE.Group();
    g.position.y = floorY(f) + SLAB;

    const cache = new Map<string, THREE.BufferGeometry>();
    const geo = (sx: number, sy: number, sz: number, round: number) => {
      const k = `${sx.toFixed(2)}|${sy.toFixed(2)}|${sz.toFixed(2)}|${round}`;
      let gg = cache.get(k);
      if (!gg) {
        const rr = Math.min(round, sx / 2, sy / 2, sz / 2) - 0.001;
        gg = T(rr > 0.005 ? new RoundedBoxGeometry(sx, sy, sz, 3, rr) : new THREE.BoxGeometry(sx, sy, sz));
        cache.set(k, gg);
      }
      return gg;
    };
    const box = (parent: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, round = 0, shadow = true) => {
      const mesh = new THREE.Mesh(geo(sx, sy, sz, round), m);
      mesh.position.set(x, y + sy / 2, z);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const cyl = (parent: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, rad: number, hgt: number, seg = 20) => {
      const mesh = new THREE.Mesh(T(new THREE.CylinderGeometry(rad, rad, hgt, seg)), m);
      mesh.position.set(x, y + hgt / 2, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // corridor, lift core and stair
    box(g, M.corridor, 0, -0.01, 0, W - 0.3, 0.02, CZ * 2, 0, false);
    box(g, M.corridor, 0, -0.01, 0, CX * 2, 0.02, D - 0.5, 0, false);
    for (const z of [-5.8, 5.8]) {
      box(g, M.core, 0, 0, z, CX * 2 - 0.5, 2.3, 7.6);
      box(g, M.poche, 0, 2.3, z, CX * 2 - 0.5, 0.03, 7.6, 0, false);
    }
    box(g, M.steel, -1.2, 0, -1.98, 1.4, 2.1, 0.06);
    box(g, M.steel, 1.2, 0, -1.98, 1.4, 2.1, 0.06);

    const WH = 2.25; // section cut height
    const WT = 0.14;
    this.units = [];
    for (const code of HOME_CODES) {
      const home = getHome(code);
      const [sx, sz] = QUARTER[code];
      const unit = new THREE.Group();
      g.add(unit);
      const X = (u: number) => sx * (CX + u * UW);
      const Z = (v: number) => sz * (CZ + v * UD);
      const rect = (u0: number, u1: number, v0: number, v1: number) => {
        const xa = X(u0), xb = X(u1), za = Z(v0), zb = Z(v1);
        return { x: (xa + xb) / 2, z: (za + zb) / 2, w: Math.abs(xb - xa), d: Math.abs(zb - za) };
      };
      const ctx: Furnish = {
        unit,
        M,
        plantG,
        lampG,
        cyl,
        put: (room, m, a, b, su, sv, hh, y = 0, round = 0) =>
          box(unit, m, X(room.u0 + a * (room.u1 - room.u0)), y, Z(room.v0 + b * (room.v1 - room.v0)), su, hh, sv, round),
        at: (room, a, b) => new THREE.Vector3(X(room.u0 + a * (room.u1 - room.u0)), 0, Z(room.v0 + b * (room.v1 - room.v0))),
      };

      const layout = home.bhk === "4 BHK" ? LAYOUT_4 : LAYOUT_3;
      for (const room of layout) {
        const r = rect(room.u0, room.u1, room.v0, room.v1);
        const wet = room.kind === "bath" || room.kind === "kitchen";
        const fl = new THREE.Mesh(T(tileUV(new THREE.BoxGeometry(r.w - 0.02, 0.03, r.d - 0.02), r.w / (wet ? 2.4 : 4), r.d / (wet ? 2.4 : 4))), wet ? M.tile : M.wood);
        fl.position.set(r.x, 0.015, r.z);
        fl.receiveShadow = true;
        unit.add(fl);

        const doorOnU1 = room.u1 < 1;
        const edges: { along: "x" | "z"; fixed: number; from: number; to: number; facade: boolean; door: boolean }[] = [
          { along: "x", fixed: Z(room.v0), from: X(room.u0), to: X(room.u1), facade: false, door: room.v0 === 0 && room.u0 === 0 },
          { along: "x", fixed: Z(room.v1), from: X(room.u0), to: X(room.u1), facade: room.v1 === 1, door: false },
          { along: "z", fixed: X(room.u0), from: Z(room.v0), to: Z(room.v1), facade: false, door: !doorOnU1 },
          { along: "z", fixed: X(room.u1), from: Z(room.v0), to: Z(room.v1), facade: room.u1 === 1, door: doorOnU1 },
        ];
        for (const e of edges) {
          const lo = Math.min(e.from, e.to);
          const hi = Math.max(e.from, e.to);
          const centre = e.along === "x" ? r.z : r.x;
          const fixed = e.fixed - Math.sign(e.fixed - centre) * WT * 0.5;
          const segs: [number, number][] = e.door && hi - lo > 2 ? [[lo, (lo + hi) / 2 - 0.48], [(lo + hi) / 2 + 0.48, hi]] : [[lo, hi]];
          for (const [a, b] of segs) {
            const len = b - a;
            const c = (a + b) / 2;
            const X0 = e.along === "x" ? c : fixed;
            const Z0 = e.along === "x" ? fixed : c;
            const sxL = (t: number) => (e.along === "x" ? len : t);
            const szL = (t: number) => (e.along === "x" ? t : len);
            if (e.facade) {
              // floor-to-ceiling glass in a slim dark frame
              box(unit, M.glass, X0, 0, Z0, sxL(0.03), 2.9, szL(0.03), 0, false);
              box(unit, M.black, X0, 0, Z0, sxL(0.08), 0.06, szL(0.08), 0, false);
            } else {
              box(unit, M.wall, X0, 0, Z0, sxL(WT), WH, szL(WT));
              box(unit, M.poche, X0, WH, Z0, sxL(WT), 0.02, szL(WT), 0, false);
            }
          }
        }
        this.furnish(room, ctx);
      }

      // the balcony off the living room
      const lv = layout.find((r) => r.kind === "living")!;
      const lr = rect(lv.u0 + 0.04, lv.u1 - 0.02, 1, 1);
      const bz = sz * (D / 2 + 0.75);
      box(unit, M.wood, lr.x, -0.02, bz, lr.w, 0.04, 1.3, 0, false);
      box(unit, M.walnut, lr.x - sx * 1.4, 0, bz, 0.7, 0.72, 0.7, 0.04);
      box(unit, M.fabric3, lr.x + sx * 0.1, 0, bz, 0.7, 0.42, 0.7, 0.12);
      box(unit, M.fabric3, lr.x + sx * 1.1, 0, bz, 0.7, 0.42, 0.7, 0.12);

      // hover tint, outline, hit volume, lamplight
      const whole = rect(0, 1, 0, 1);
      const tint = box(unit, T(new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0, depthWrite: false })), whole.x, 0.04, whole.z, whole.w - 0.1, 0.01, whole.d - 0.1, 0, false);
      const og = T(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(X(0), 0.08, Z(0)),
          new THREE.Vector3(X(1), 0.08, Z(0)),
          new THREE.Vector3(X(1), 0.08, Z(1)),
          new THREE.Vector3(X(0), 0.08, Z(1)),
        ]),
      );
      const outline = new THREE.LineLoop(og, T(new THREE.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0 })));
      unit.add(outline);
      const hit = box(unit, T(new THREE.MeshBasicMaterial({ visible: false })), whole.x, 0, whole.z, whole.w, 2.6, whole.d, 0, false);
      hit.userData.home = code;

      const lights: THREE.PointLight[] = [];
      const lp: [number, number][] = [[X(0.76), Z(0.72)]];
      if (this.hi) lp.push([X(0.3), Z(0.7)]);
      for (const [x, z] of lp) {
        const l = new THREE.PointLight(0xffc890, 0, 11, 1.4);
        l.position.set(x, 2.5, z);
        unit.add(l);
        lights.push(l);
      }

      const label = document.createElement("button");
      label.type = "button";
      label.className = "ev3-pin";
      const sold = isSold(f, code);
      label.toggleAttribute("data-sold", sold);
      label.innerHTML = `<b>${code}</b><span>${home.bhk}${sold ? " · Sold" : ""}</span>`;
      label.setAttribute("aria-label", `Home ${code}, ${home.bhk}, ${home.side}${sold ? ", sold" : ""}`);
      label.addEventListener("pointerenter", () => this.cb.onHoverHome(code));
      label.addEventListener("pointerleave", () => this.cb.onHoverHome(null));
      label.addEventListener("click", () => this.cb.onPickHome(code));
      this.labels.appendChild(label);

      this.units.push({ code, hit, tint, outline, lights, center: new THREE.Vector3(whole.x, floorY(f) + SLAB, whole.z), label, hot: 0 });
    }

    this.scene.add(g);
    this.interior = g;
    this.interiorTrash = trash;
    this.setEvening(this.evening);
  }

  private furnish(room: Room, c: Furnish) {
    const { put, at, M, unit, cyl } = c;
    const span = (m: number) => m / ((room.u1 - room.u0) * UW); // metres → room fraction along u
    const plant = (a: number, b: number, s: number) => {
      const p = at(room, a, b);
      cyl(unit, M.pot, p.x, 0, p.z, 0.22 * s, 0.45 * s);
      const leaf = new THREE.Mesh(c.plantG, M.plant);
      leaf.scale.setScalar(0.55 * s);
      leaf.position.set(p.x, 0.95 * s, p.z);
      leaf.castShadow = true;
      leaf.customDepthMaterial = this.plants().depth;
      unit.add(leaf);
    };
    const lamp = (a: number, b: number, y: number, r = 0.16) => {
      const p = at(room, a, b);
      const m = new THREE.Mesh(c.lampG, M.lamp);
      m.scale.setScalar(r);
      m.position.set(p.x, y, p.z);
      unit.add(m);
    };
    switch (room.kind) {
      case "living": {
        put(room, M.rug, 0.42, 0.55, 3.6, 2.6, 0.015, 0.03);
        // sofa facing the window: base, seat cushions, back, arms, throw cushions
        put(room, M.fabric, 0.42, 0.3, 3, 1, 0.4, 0.03, 0.08);
        for (const a of [-0.95, 0, 0.95]) put(room, M.fabric, 0.42 + span(a), 0.32, 0.92, 0.86, 0.16, 0.43, 0.07);
        put(room, M.fabric, 0.42, 0.17, 3, 0.26, 0.82, 0.03, 0.1);
        for (const s of [-1, 1]) put(room, M.fabric, 0.42 + s * span(1.55), 0.3, 0.24, 1, 0.62, 0.03, 0.1);
        put(room, M.fabric2, 0.42 - span(0.9), 0.23, 0.45, 0.16, 0.42, 0.55, 0.06);
        put(room, M.fabric3, 0.42 + span(0.9), 0.23, 0.45, 0.16, 0.42, 0.55, 0.06);
        // marble coffee table and a lounge chair
        const ct = at(room, 0.42, 0.6);
        cyl(unit, M.walnut, ct.x, 0.03, ct.z, 0.32, 0.3);
        cyl(unit, M.marble, ct.x, 0.33, ct.z, 0.62, 0.05, 40);
        put(room, M.fabric2, 0.12, 0.72, 0.85, 0.85, 0.4, 0.03, 0.14);
        put(room, M.fabric2, 0.12, 0.66, 0.85, 0.2, 0.75, 0.03, 0.08);
        // media wall
        put(room, M.walnut, 0.42, 0.04, 2.4, 0.42, 0.45, 0.03, 0.02);
        put(room, M.screen, 0.42, 0.05, 1.6, 0.05, 0.92, 0.95, 0.01);
        // dining for six under three pendants
        put(room, M.oak, 0.84, 0.36, 1, 2.1, 0.05, 0.72, 0.02);
        put(room, M.black, 0.84, 0.25, 0.08, 0.08, 0.7, 0.03);
        put(room, M.black, 0.84, 0.47, 0.08, 0.08, 0.7, 0.03);
        for (const b of [0.2, 0.36, 0.52])
          for (const s of [-1, 1]) {
            const a = 0.84 + s * span(0.72);
            put(room, M.fabric3, a, b, 0.46, 0.46, 0.08, 0.42, 0.04);
            put(room, M.black, a, b, 0.4, 0.4, 0.42, 0.03);
            put(room, M.fabric3, a + s * span(0.22), b, 0.07, 0.44, 0.42, 0.5, 0.03);
          }
        for (const b of [0.24, 0.36, 0.48]) lamp(0.84, b, 1.75, 0.13);
        plant(0.95, 0.9, 1.4);
        plant(0.06, 0.08, 1.1);
        const fl = at(room, 0.08, 0.36);
        cyl(unit, M.black, fl.x, 0.03, fl.z, 0.03, 1.5, 8);
        lamp(0.08, 0.36, 1.6, 0.2);
        break;
      }
      case "master":
      case "bed": {
        const big = room.kind === "master";
        const bw = big ? 2 : 1.7;
        put(room, M.rug, 0.5, 0.55, bw + 1.2, 2.2, 0.015, 0.03);
        put(room, M.fabric3, 0.5, 0.52, bw + 0.08, 2.15, 0.3, 0.08, 0.06); // base
        put(room, M.linen, 0.5, 0.52, bw, 2.05, 0.24, 0.38, 0.1); // mattress
        put(room, big ? M.fabric : M.fabric3, 0.5, 0.62, bw + 0.04, 1.3, 0.1, 0.56, 0.05); // duvet
        put(room, M.fabric2, 0.5, 0.75, bw + 0.06, 0.45, 0.04, 0.66, 0.02); // throw
        put(room, M.linen, 0.5 - span(bw / 4), 0.27, 0.66, 0.36, 0.16, 0.62, 0.08);
        put(room, M.linen, 0.5 + span(bw / 4), 0.27, 0.66, 0.36, 0.16, 0.62, 0.08);
        put(room, M.fabric3, 0.5, 0.17, bw + 0.3, 0.12, 1.15, 0.03, 0.05); // headboard
        for (const s of [-1, 1]) {
          const a = 0.5 + s * span(bw / 2 + 0.45);
          put(room, M.walnut, a, 0.2, 0.5, 0.42, 0.5, 0.03, 0.03);
          lamp(a, 0.2, 0.78, 0.12);
        }
        put(room, M.oak, 0.5, 0.95, 2.2, 0.6, 2.1, 0.03, 0.02); // wardrobe
        put(room, M.black, 0.5, 0.92, 0.02, 0.62, 2.0, 0.05);
        if (big) {
          put(room, M.fabric2, 0.86, 0.75, 0.8, 0.8, 0.42, 0.03, 0.14);
          plant(0.92, 0.55, 1.1);
        }
        break;
      }
      case "study": {
        put(room, M.oak, 0.5, 0.14, 1.6, 0.7, 0.05, 0.73, 0.02);
        put(room, M.black, 0.5, 0.14, 1.5, 0.6, 0.7, 0.03);
        put(room, M.screen, 0.5, 0.08, 0.6, 0.04, 0.38, 0.8, 0.01);
        put(room, M.fabric3, 0.5, 0.3, 0.55, 0.55, 0.48, 0.03, 0.12);
        put(room, M.fabric, 0.5, 0.72, 1, 2, 0.42, 0.03, 0.12); // day bed
        put(room, M.walnut, 0.08, 0.5, 0.36, 2.2, 1.8, 0.03, 0.02); // shelves
        plant(0.85, 0.94, 1);
        break;
      }
      case "kitchen": {
        put(room, M.white, 0.5, 0.1, 3.2, 0.62, 0.86, 0.03, 0.02);
        put(room, M.marble, 0.5, 0.1, 3.3, 0.68, 0.04, 0.89, 0.01);
        put(room, M.white, 0.1, 0.55, 0.62, 2.4, 0.86, 0.03, 0.02);
        put(room, M.marble, 0.1, 0.55, 0.68, 2.5, 0.04, 0.89, 0.01);
        put(room, M.black, 0.35, 0.1, 0.6, 0.5, 0.01, 0.93); // hob
        put(room, M.steel, 0.65, 0.1, 0.55, 0.4, 0.01, 0.93); // sink
        put(room, M.walnut, 0.56, 0.56, 1.7, 0.9, 0.88, 0.03, 0.03); // island
        put(room, M.marble, 0.56, 0.56, 1.8, 1, 0.05, 0.91, 0.02);
        for (const a of [-0.55, 0, 0.55]) {
          const p = at(room, 0.56 + span(a), 0.78);
          cyl(unit, M.black, p.x, 0, p.z, 0.04, 0.62, 8);
          cyl(unit, M.fabric2, p.x, 0.62, p.z, 0.2, 0.06);
        }
        put(room, M.steel, 0.9, 0.1, 0.85, 0.7, 1.95, 0.03, 0.02); // fridge
        for (const a of [-0.45, 0.45]) lamp(0.56 + span(a), 0.56, 1.8, 0.11);
        break;
      }
      case "bath": {
        put(room, M.ceramic, 0.5, 0.78, 1.7, 0.8, 0.55, 0.03, 0.25); // tub
        put(room, M.tile, 0.5, 0.78, 1.5, 0.6, 0.02, 0.56, 0.02);
        put(room, M.walnut, 0.26, 0.15, 1.1, 0.5, 0.5, 0.35, 0.03); // floating vanity
        put(room, M.ceramic, 0.26, 0.15, 0.5, 0.38, 0.12, 0.85, 0.06);
        put(room, M.ceramic, 0.8, 0.16, 0.4, 0.62, 0.4, 0.03, 0.15); // wc
        put(room, M.glass, 0.62, 0.35, 0.02, 1.1, 2.0, 0.03);
        lamp(0.26, 0.1, 1.7, 0.08);
        break;
      }
    }
  }

  private clearInterior() {
    for (const u of this.units) u.label.remove();
    this.units = [];
    if (this.interior) {
      this.scene.remove(this.interior);
      this.interior = null;
    }
    this.interiorTrash.forEach((t) => t.dispose());
    this.interiorTrash = [];
  }

  /* ── views ─────────────────────────────────────────────────────── */
  setView(v: View) {
    const prev = this.view;
    this.view = { ...v };
    const t = this.clock.getElapsedTime();
    if (v.mode === "tower") {
      this.clearInterior();
      this.restoreSkin();
      // the stack settles back, top floor first
      for (const r of this.floors) this.liftTo(r, 0, t + (F - r.f) * 0.03, 1.6);
      this.frameTower(false);
    } else {
      if (!this.interior || v.floor !== prev.floor || prev.mode === "tower") {
        this.buildInterior(v.floor);
        this.restoreSkin();
        this.fadeSkin(v.floor);
        // the floors above peel away one after another, nearest first
        for (const r of this.floors) {
          if (r.f > v.floor) this.liftTo(r, 95 + (r.f - v.floor) * 4, t + 0.15 + (r.f - v.floor) * 0.05, 2);
          else this.liftTo(r, 0, t, 1.4);
        }
      }
      if (v.mode === "floor") this.frameFloor(v.floor);
      else if (v.home) this.frameHome(v.floor, v.home);
    }
    if (this.gtao) this.gtao.enabled = v.mode !== "tower";
    this.applyLimits();
  }

  private liftTo(r: FloorRig, to: number, start: number, dur: number) {
    if (Math.abs(r.lift.to - to) < 0.01 && Math.abs(r.lift.now - to) < 0.01) return;
    r.lift = this.reduced ? { from: to, to, start: 0, dur: 1, now: to } : { from: r.lift.now, to, start, dur, now: r.lift.now };
  }

  /** the open floor's glass and fins dissolve rather than vanish */
  private fadeSkin(f: number) {
    const rig = this.floors[f - 1];
    const mats: THREE.Material[] = [];
    rig.skin.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.userData.orig = m.material;
      const c = (m.material as THREE.Material).clone();
      c.userData.o = c.opacity;
      c.transparent = true;
      c.depthWrite = false;
      m.material = c;
      mats.push(c);
    });
    this.skinFade = { rig, mats, start: this.clock.getElapsedTime() };
  }
  private restoreSkin() {
    if (!this.skinFade) return;
    const { rig, mats } = this.skinFade;
    rig.skin.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.userData.orig) {
        m.material = m.userData.orig;
        delete m.userData.orig;
      }
    });
    rig.skin.visible = true;
    mats.forEach((m) => m.dispose());
    this.skinFade = null;
  }

  private applyLimits() {
    const c = this.controls;
    const tower = this.view.mode === "tower";
    c.enableZoom = !tower;
    if (tower) {
      c.minPolarAngle = 1.0;
      c.maxPolarAngle = 1.66;
      c.minDistance = 60;
      c.maxDistance = 600;
    } else if (this.view.mode === "floor") {
      c.minPolarAngle = 0.15;
      c.maxPolarAngle = 1.12;
      c.minDistance = 26;
      c.maxDistance = 140;
    } else {
      c.minPolarAngle = 0.25;
      c.maxPolarAngle = 1.3;
      c.minDistance = 7;
      c.maxDistance = 60;
    }
    this.renderer.domElement.style.touchAction = tower ? "pan-y" : "none";
  }

  /** how much further back to stand so the frame fits above a bottom sheet */
  private fit() {
    const h = this.host.clientHeight || 1;
    return h / Math.max(h * 0.4, h - this.insets.bottom);
  }
  private bearing() {
    const d = this.camera.position.clone().sub(this.controls.target).setY(0);
    if (d.lengthSq() < 1) d.set(0.55, 0, 0.83);
    return d.normalize();
  }
  private frameTower(instant: boolean) {
    const t = new THREE.Vector3(0, (TOP + 14) / 2, 0);
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(this.camera.aspect, 0.3);
    const tall = (TOP + 40) / 2 / Math.tan(fov / 2);
    const wide = (W + 26) / 2 / (Math.tan(fov / 2) * aspect);
    const dist = Math.max(tall, wide) * 1.04 * this.fit();
    const p = t.clone().addScaledVector(this.bearing(), dist).setY(t.y - dist * 0.04);
    this.flyTo(p, t, instant ? 0 : 2.6);
  }
  private frameFloor(f: number) {
    const y = floorY(f);
    const t = new THREE.Vector3(0, y, 0);
    const dist = (this.camera.aspect < 0.9 ? 105 : 80) * this.fit();
    const p = t.clone().addScaledVector(this.bearing(), dist * 0.62).setY(y + dist * 0.78);
    this.flyTo(p, t, 2.8);
  }
  private frameHome(f: number, code: HomeCode) {
    const [sx, sz] = QUARTER[code];
    const y = floorY(f) + SLAB;
    const c = new THREE.Vector3(sx * (CX + UW * 0.58), y + 0.5, sz * (CZ + UD * 0.58));
    const out = new THREE.Vector3(sx * 0.6, 0, sz).normalize();
    const dist = (this.camera.aspect < 0.9 ? 34 : 24) * this.fit();
    const p = c.clone().addScaledVector(out, dist * 0.66).setY(y + dist * 0.7);
    this.flyTo(p, c, 2.3);
  }

  /** ease the target and the camera's orbit (distance, height, bearing) together, so the camera swings round the tower rather than cutting through it */
  private flyTo(p: THREE.Vector3, t: THREE.Vector3, dur: number) {
    if (this.reduced || dur === 0) {
      this.camera.position.copy(p);
      this.controls.target.copy(t);
      this.tween = null;
      this.controls.update();
      return;
    }
    const s0 = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    const s1 = new THREE.Spherical().setFromVector3(p.clone().sub(t));
    while (s1.theta - s0.theta > Math.PI) s1.theta -= Math.PI * 2;
    while (s0.theta - s1.theta > Math.PI) s1.theta += Math.PI * 2;
    this.tween = { t0: this.controls.target.clone(), t1: t.clone(), s0, s1, start: this.clock.getElapsedTime(), dur };
  }

  /* ── state from the panel ─────────────────────────────────────── */
  /** during the guided tour the tower turns on its own, a little faster */
  setTouring(on: boolean) {
    this.touring = on;
    this.controls.autoRotateSpeed = on ? 0.7 : 0.28;
    this.idleUntil = 0;
  }
  /** a full-screen photograph covers the model: stop drawing it meanwhile */
  private paused = false;
  setPaused(on: boolean) {
    this.paused = on;
  }
  setHoverFloor(f: number | null) {
    this.hoverFloor = f;
  }
  setHoverHome(h: HomeCode | null) {
    this.hoverHome = h;
  }
  setInsets(left: number, bottom: number) {
    const first = this.insets.left === 0 && this.insets.bottom === 0;
    this.insets = { left, bottom };
    this.resize();
    if (!first) return;
    const v = this.view;
    if (v.mode === "tower") this.frameTower(!this.tween);
    else if (v.mode === "floor") this.frameFloor(v.floor);
    else if (v.home) this.frameHome(v.floor, v.home);
  }

  /** t from 0 (5:15 pm, low sun) to 1 (6:30 pm, night) */
  setEvening(t: number) {
    this.evening = t;
    const u = this.sky.uniforms;
    eve("top", t, u.top.value);
    eve("mid", t, u.mid.value);
    eve("low", t, u.low.value);
    eve("sun", t, u.sunCol.value);
    eve("cloudLit", t, u.cloudLit.value);
    eve("cloudDark", t, u.cloudDark.value);
    const elev = THREE.MathUtils.lerp(0.2, -0.12, t);
    const sd = (u.sunDir.value as THREE.Vector3).set(-Math.cos(elev) * 0.94, Math.sin(elev), -Math.cos(elev) * 0.34).normalize();
    u.stars.value = THREE.MathUtils.smoothstep(t, 0.62, 1);
    const fog = this.scene.fog as THREE.FogExp2;
    eve("fog", t, fog.color);
    fog.density = THREE.MathUtils.lerp(0.0021, 0.0014, t);

    eve("sun", t, this.sun.color);
    this.sun.intensity = THREE.MathUtils.lerp(3.4, 0, THREE.MathUtils.smoothstep(t, 0, 0.78));
    this.tmp.copy(sd).setY(Math.max(sd.y, 0.03)).normalize();
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.tmp, 600);
    this.hemi.intensity = THREE.MathUtils.lerp(0.75, 0.16, t);
    this.hemi.color.copy(eve("mid", t, this.tmpC)).lerp(new THREE.Color(0xffffff), 0.45);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.9, 0.35, t);

    const night = THREE.MathUtils.smoothstep(t, 0.05, 0.85);
    const lit = THREE.MathUtils.lerp(0.55, 2.2, night);
    this.glassMats.forEach((m) => (m.emissiveIntensity = lit));
    this.cityMat.emissiveIntensity = lit * 0.8;
    for (const gl of this.glows) {
      const k = THREE.MathUtils.lerp(gl.day, gl.night, night);
      if (gl.std) gl.std.emissiveIntensity = k;
      if (gl.basic && gl.color) gl.basic.color.copy(gl.color).multiplyScalar(k);
    }
    this.bloom.strength = THREE.MathUtils.lerp(0.35, 0.75, night);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.0, 1.1, night);
    for (const un of this.units) un.lights.forEach((l) => (l.intensity = THREE.MathUtils.lerp(1.5, 9, night)));

    // the glass reflects this sky: bake it again once the slider rests
    window.clearTimeout(this.envTimer);
    this.envTimer = window.setTimeout(() => this.bakeEnv(), this.envRT ? 90 : 0);
  }
  private bakeEnv() {
    const rt = this.pmrem.fromScene(this.skyScene, 0.02, 0.1, 200);
    this.scene.environment = rt.texture;
    this.envRT?.dispose();
    this.envRT = rt;
  }

  /* ── pointer ─────────────────────────────────────────────────── */
  private pick(e: PointerEvent): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    if (this.view.mode === "tower") return this.ray.intersectObjects(this.floors.map((r) => r.glow), false)[0] ?? null;
    return this.ray.intersectObjects(this.units.map((u) => u.hit), false)[0] ?? null;
  }
  private onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.tween || e.buttons) return;
    const h = this.pick(e);
    if (this.view.mode === "tower") {
      const f = (h?.object.userData.floor as number | undefined) ?? null;
      if (f !== this.hoverFloor) this.cb.onHoverFloor(f);
    } else {
      const c = (h?.object.userData.home as HomeCode | undefined) ?? null;
      if (c !== this.hoverHome) this.cb.onHoverHome(c);
    }
    this.renderer.domElement.style.cursor = h ? "pointer" : "grab";
  };
  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY, type: e.pointerType };
  };
  private onUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || this.tween) return;
    const h = this.pick(e);
    if (this.view.mode === "tower") {
      const f = h?.object.userData.floor as number | undefined;
      if (!f) return;
      if (d.type !== "mouse" && this.hoverFloor !== f) this.cb.onHoverFloor(f);
      else this.cb.onPickFloor(f);
    } else {
      const c = h?.object.userData.home as HomeCode | undefined;
      if (!c) return;
      if (d.type !== "mouse" && this.hoverHome !== c && this.view.mode === "floor") this.cb.onHoverHome(c);
      else this.cb.onPickHome(c);
    }
  };
  private onLeave = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (this.view.mode === "tower") this.cb.onHoverFloor(null);
    else this.cb.onHoverHome(null);
  };
  private onInteract = () => {
    this.idleUntil = this.clock.getElapsedTime() + 7;
  };

  /* ── frame loop ─────────────────────────────────────────────── */
  private resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    const ox = -this.insets.left * 0.5;
    const oy = this.insets.bottom * 0.5;
    if (ox || oy) this.camera.setViewOffset(w, h, ox, oy, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private moveCars(dt: number) {
    const { body, cabin, head, tail } = this.carMeshes;
    const yAxis = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const p = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);
    this.cars.forEach((c, i) => {
      c.s += c.speed * c.dir * (this.reduced ? 0 : dt);
      if (c.s > 880) c.s = -880;
      if (c.s < -880) c.s = 880;
      const rd = ROADS[c.road];
      if (rd.axis === "x") {
        pos.set(c.s, 0, rd.at + c.lane);
        fwd.set(c.dir, 0, 0);
      } else {
        pos.set(rd.at + c.lane, 0, c.s);
        fwd.set(0, 0, c.dir);
      }
      this.q.setFromAxisAngle(yAxis, Math.atan2(-fwd.z, fwd.x));
      body.setMatrixAt(i, this.mm.compose(p.copy(pos).setY(0.62), this.q, one));
      cabin.setMatrixAt(i, this.mm.compose(p.copy(pos).addScaledVector(fwd, -0.25).setY(1.38), this.q, one));
      head.setMatrixAt(i, this.mm.compose(p.copy(pos).addScaledVector(fwd, 2.2).setY(0.72), this.q, one));
      tail.setMatrixAt(i, this.mm.compose(p.copy(pos).addScaledVector(fwd, -2.2).setY(0.78), this.q, one));
    });
    this.q.identity();
    for (const m of [body, cabin, head, tail]) m.instanceMatrix.needsUpdate = true;
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.paused) {
      this.clock.getDelta();
      return;
    }
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = this.clock.elapsedTime;
    this.sky.uniforms.time.value = now;
    this.wind.value = now;

    if (this.tween) {
      const tw = this.tween;
      const e = smooth((now - tw.start) / tw.dur);
      this.controls.target.lerpVectors(tw.t0, tw.t1, e);
      // distance eases on a log scale so long pull-backs don't rush at the start
      const rad = Math.exp(THREE.MathUtils.lerp(Math.log(tw.s0.radius), Math.log(tw.s1.radius), e));
      const sp = new THREE.Spherical(rad, THREE.MathUtils.lerp(tw.s0.phi, tw.s1.phi, e), THREE.MathUtils.lerp(tw.s0.theta, tw.s1.theta, e));
      this.camera.position.setFromSpherical(sp).add(this.controls.target);
      this.camera.lookAt(this.controls.target);
      if (now - tw.start >= tw.dur) this.tween = null;
      this.controls.enabled = !this.tween;
    }
    this.controls.autoRotate = this.view.mode === "tower" && !this.reduced && (this.touring || (this.hoverFloor === null && now > this.idleUntil)) && !this.tween;

    for (const r of this.floors) {
      const L = r.lift;
      L.now = L.from + (L.to - L.from) * smooth((now - L.start) / L.dur);
      r.group.position.y = floorY(r.f) + L.now;
      r.group.visible = L.now < 90;
      const target = this.view.mode === "tower" && r.f === this.hoverFloor ? 1 : 0;
      r.glowNow += (target - r.glowNow) * (1 - Math.exp(-12 * dt));
      (r.glow.material as THREE.MeshBasicMaterial).opacity = r.glowNow * (0.2 + Math.sin(now * 2.6) * 0.03);
      (r.edge.material as THREE.LineBasicMaterial).opacity = r.glowNow;
    }
    const topLift = this.floors[F - 1].lift.now;
    this.crown.position.y = TOP + topLift;
    this.crown.visible = topLift < 90;

    if (this.skinFade) {
      const o = 1 - smooth((now - this.skinFade.start) / 0.9);
      for (const m of this.skinFade.mats) m.opacity = o * (m.userData.o ?? 1);
      this.skinFade.rig.skin.visible = o > 0.01;
    }

    this.moveCars(dt);

    const rect = this.host.getBoundingClientRect();
    for (const u of this.units) {
      const want = this.view.mode === "floor" && u.code === this.hoverHome ? 1 : 0;
      u.hot += (want - u.hot) * (1 - Math.exp(-12 * dt));
      (u.tint.material as THREE.MeshBasicMaterial).opacity = u.hot * 0.22;
      (u.outline.material as THREE.LineBasicMaterial).opacity = Math.max(u.hot, this.view.mode === "floor" ? 0.3 : 0);
      this.tmp.copy(u.center).setY(u.center.y + 2.9).project(this.camera);
      const show = this.view.mode === "floor" && !this.tween && this.tmp.z < 1;
      const tf = `translate(${Math.round(((this.tmp.x + 1) / 2) * rect.width)}px, ${Math.round(((1 - this.tmp.y) / 2) * rect.height)}px) translate(-50%, -100%)`;
      if (u.label.style.transform !== tf) u.label.style.transform = tf;
      u.label.toggleAttribute("data-on", show);
      u.label.toggleAttribute("data-hot", u.code === this.hoverHome);
      u.label.tabIndex = show ? 0 : -1;
    }

    if (!this.tween) this.controls.update();
    this.composer.render(dt);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.envTimer);
    this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointermove", this.onMove);
    el.removeEventListener("pointerdown", this.onDown);
    el.removeEventListener("pointerup", this.onUp);
    el.removeEventListener("pointerleave", this.onLeave);
    this.controls.dispose();
    this.restoreSkin();
    this.clearInterior();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.trash.forEach((d) => d.dispose());
    this.sky.dispose();
    this.envRT?.dispose();
    this.pmrem.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    el.remove();
  }
}

type Furnish = {
  unit: THREE.Group;
  M: Record<string, THREE.Material>;
  plantG: THREE.BufferGeometry;
  lampG: THREE.BufferGeometry;
  put: (room: Room, m: THREE.Material, a: number, b: number, su: number, sv: number, h: number, y?: number, round?: number) => THREE.Mesh;
  at: (room: Room, a: number, b: number) => THREE.Vector3;
  cyl: (p: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, r: number, h: number, seg?: number) => THREE.Mesh;
};
