import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EVARAA, HOME_CODES, getHome, isSold, type HomeCode } from "./data";

/* ════════════════════════════════════════════════════════════════════
   Evaraa in 3D. A procedural tower (no model files): hover a floor to
   light it, click to lift the floors above away and look into that
   floor's four homes, click a home to fly down into it.
   Plain three.js; the React side (Evaraa.tsx) drives it through
   setView / setHoverFloor / setHoverHome / setEvening.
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
const FH = 3.4; // floor to floor
const LOBBY = 6.4;
const W = 32; // tower width (x)
const D = 20; // tower depth (z)
const CX = 3; // half width of the core strip
const CZ = 1.5; // half width of the corridor
const UW = W / 2 - CX; // unit extent along x
const UD = D / 2 - CZ; // unit extent along z
const TOP = LOBBY + F * FH;
const floorY = (f: number) => LOBBY + (f - 1) * FH;

/** which quarter of the plate each home sits in: x sign, z sign (z+ is the city side) */
const QUARTER: Record<HomeCode, [number, number]> = { A: [-1, 1], B: [-1, -1], C: [1, -1], D: [1, 1] };

/* ── room layouts, in unit coordinates: u from core (0) to the end wall (1), v from corridor (0) to the façade (1) ── */
type RoomKind = "living" | "master" | "bed" | "study" | "kitchen" | "bath";
type Room = { kind: RoomKind; u0: number; u1: number; v0: number; v1: number };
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

/* ── small helpers ───────────────────────────────────────────────── */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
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

/** façade glass: one row per floor, lit and dark panes, behind mullions */
function facadeTexture(cols: number, seed: number) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const r = rng(seed);
  const rh = c.height / F;
  const cw = c.width / cols;
  g.fillStyle = "#0c1018";
  g.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < F; row++) {
    for (let k = 0; k < cols; k++) {
      const x = k * cw;
      const y = c.height - (row + 1) * rh; // row 0 at the bottom
      const p = r();
      let fill: CanvasGradient | string;
      if (p < 0.55) {
        const gr = g.createLinearGradient(0, y, 0, y + rh);
        const warm = 0.75 + r() * 0.25;
        gr.addColorStop(0, `rgba(255,${Math.round(200 * warm)},${Math.round(140 * warm)},1)`);
        gr.addColorStop(1, `rgba(255,${Math.round(170 * warm)},${Math.round(100 * warm)},1)`);
        fill = gr;
      } else if (p < 0.75) fill = "#3b2c22";
      else fill = "#121722";
      g.fillStyle = fill;
      g.fillRect(x + 3, y + rh * 0.12, cw - 6, rh * 0.8);
      // a drawn curtain in some lit panes
      if (p < 0.55 && r() < 0.35) {
        g.fillStyle = "rgba(120,80,50,0.55)";
        g.fillRect(x + 3, y + rh * 0.12, (cw - 6) * (0.2 + r() * 0.3), rh * 0.8);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** generic city windows for the low-rise neighbours */
function cityTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  const r = rng(7);
  g.fillStyle = "#151820";
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const p = r();
      g.fillStyle = p < 0.35 ? "#ffcf8f" : p < 0.5 ? "#6d5440" : "#1d222c";
      g.fillRect(x * 16 + 3, y * 16 + 4, 10, 8);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** plane whose UVs sample one floor's band of a façade texture */
function bandPlane(w: number, h: number, floor: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const v0 = (floor - 1) / F;
  const v1 = floor / F;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) > 0.5 ? v1 : v0);
  return g;
}

/* ── sky ─────────────────────────────────────────────────────────── */
const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;
}`;
const SKY_FRAG = /* glsl */ `
uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sunDir; uniform vec3 sunCol; uniform float stars;
varying vec3 vDir;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
void main() {
  float y = vDir.y;
  vec3 c = mix(low, mid, smoothstep(-0.02, 0.12, y));
  c = mix(c, top, smoothstep(0.1, 0.65, y));
  float s = max(dot(vDir, normalize(sunDir)), 0.0);
  c += sunCol * (pow(s, 6.0) * 0.45 + pow(s, 120.0) * 1.2);
  vec3 q = floor(vDir * 380.0);
  float st = step(0.9975, h(q)) * smoothstep(0.15, 0.6, y) * stars;
  c += vec3(st);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/* evening keyframes: t = 0 is 5:15 pm, t = 1 is 6:30 pm */
const EVE = {
  top: [col("#4d74b0"), col("#28396e"), col("#070b1c")],
  mid: [col("#e7a979"), col("#9a5d78"), col("#1a1d3a")],
  low: [col("#ffcf96"), col("#f08a5d"), col("#3a2a3c")],
  sun: [col("#ffc47e"), col("#ff7a45"), col("#5a2a40")],
  fog: [col("#c99a84"), col("#6e4e66"), col("#10132a")],
};
function eveCol(key: keyof typeof EVE, t: number, out: THREE.Color) {
  const k = EVE[key];
  if (t < 0.5) return out.copy(k[0]).lerp(k[1], t / 0.5);
  return out.copy(k[1]).lerp(k[2], (t - 0.5) / 0.5);
}

/* ── the scene ───────────────────────────────────────────────────── */
type FloorRig = {
  f: number;
  group: THREE.Group;
  glass: THREE.Mesh[];
  /** everything outside the slab: glass, fins, balconies; hidden when the floor is open */
  skin: THREE.Object3D[];
  glow: THREE.Mesh;
  edge: THREE.LineSegments;
  lift: number;
  liftTo: number;
  glowNow: number;
};
type UnitRig = {
  code: HomeCode;
  hit: THREE.Mesh;
  tint: THREE.Mesh;
  outline: THREE.LineLoop;
  light: THREE.PointLight;
  center: THREE.Vector3;
  label: HTMLButtonElement;
  hot: number;
};

export class EvaraaScene {
  private host: HTMLElement;
  private labels: HTMLElement;
  private cb: Callbacks;
  private reduced: boolean;
  renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private raf = 0;
  private ro: ResizeObserver;
  private disposables: { dispose: () => void }[] = [];

  private floors: FloorRig[] = [];
  private crown = new THREE.Group();
  private interior: THREE.Group | null = null;
  private units: UnitRig[] = [];

  private sky!: THREE.ShaderMaterial;
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private glassMats: THREE.MeshStandardMaterial[] = [];
  private cityMat!: THREE.MeshStandardMaterial;
  private lampMat!: THREE.MeshBasicMaterial;
  private lobbyMat!: THREE.MeshStandardMaterial;

  private view: View = { mode: "tower", floor: EVARAA.defaultFloor, home: null };
  private hoverFloor: number | null = null;
  private hoverHome: HomeCode | null = null;
  private evening = 0.55;
  private insets = { left: 0, bottom: 0 };

  private tween: { p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; start: number; dur: number } | null = null;
  private idleUntil = 0;
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private down: { x: number; y: number; type: string } | null = null;
  private tmp = new THREE.Vector3();
  private tmpC = new THREE.Color();

  constructor(host: HTMLElement, labels: HTMLElement, cb: Callbacks, reduced: boolean) {
    this.host = host;
    this.labels = labels;
    this.cb = cb;
    this.reduced = reduced;

    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.domElement.className = "ev3-canvas";
    host.appendChild(r.domElement);
    this.renderer = r;

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.5, 2500);
    this.camera.position.set(78, 26, 118);

    const pmrem = new THREE.PMREMGenerator(r);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = env;
    this.disposables.push(env, pmrem);

    this.scene.fog = new THREE.Fog(0x6e4e66, 160, 900);

    this.buildSky();
    this.buildLights();
    this.buildGround();
    this.buildNeighbours();
    this.buildTower();

    const c = new OrbitControls(this.camera, r.domElement);
    c.target.set(0, TOP * 0.48, 0);
    c.enableDamping = true;
    c.dampingFactor = 0.07;
    c.enablePan = false;
    c.rotateSpeed = 0.55;
    c.zoomSpeed = 0.7;
    c.autoRotateSpeed = 0.35;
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

  /* ── build ─────────────────────────────────────────────────────── */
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
        stars: { value: 0 },
      },
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), this.sky);
    m.renderOrder = -1;
    m.frustumCulled = false;
    this.scene.add(m);
  }

  private buildLights() {
    this.hemi = new THREE.HemisphereLight(0xffd6b0, 0x1a1c26, 0.8);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffb070, 2);
    this.sun.position.set(-300, 40, -110);
    this.scene.add(this.sun);
    const fill = new THREE.DirectionalLight(0x8aa2ff, 0.25);
    fill.position.set(200, 120, 200);
    this.scene.add(fill);
  }

  private buildGround() {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), new THREE.MeshStandardMaterial({ color: 0x1f2621, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    this.scene.add(ground);

    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(96, 70), new THREE.MeshStandardMaterial({ color: 0x8a8173, roughness: 0.9 }));
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.04;
    this.scene.add(plaza);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ color: 0x2b5b70, roughness: 0.05, metalness: 0.3, emissive: 0x0d2a3a }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(-24, 0.08, 26);
    this.scene.add(water);

    // roads: a boulevard in front, a street behind and to each side
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.95 });
    const roads: [number, number, number, number][] = [
      [0, 48, 1400, 14],
      [0, -52, 1400, 10],
      [70, 0, 10, 1400],
      [-72, 0, 10, 1400],
    ];
    const lampPts: THREE.Vector3[] = [];
    for (const [x, z, w, d] of roads) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), roadMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.06, z);
      this.scene.add(m);
      const along = w > d;
      for (let s = -600; s <= 600; s += 22) {
        const off = (along ? d : w) / 2 + 1;
        for (const side of [-1, 1]) lampPts.push(along ? new THREE.Vector3(s, 5, z + side * off) : new THREE.Vector3(x + side * off, 5, s));
      }
    }
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0xffc27a });
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), this.lampMat, lampPts.length);
    const mm = new THREE.Matrix4();
    lampPts.forEach((p, i) => lamps.setMatrixAt(i, mm.makeTranslation(p.x, p.y, p.z)));
    this.scene.add(lamps);

    // trees around the plaza and along the boulevard
    const r = rng(11);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 260; i++) {
      const a = r() * Math.PI * 2;
      const d = 36 + r() * 90;
      const p = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d * 0.8);
      if (Math.abs(p.z - 48) < 9 || Math.abs(p.z + 52) < 7 || Math.abs(p.x - 70) < 7 || Math.abs(p.x + 72) < 7) continue;
      pts.push(p);
    }
    for (let x = -44; x <= 44; x += 8) pts.push(new THREE.Vector3(x, 0, 32), new THREE.Vector3(x, 0, -32));
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x2f4a2e, roughness: 1, flatShading: true }), pts.length);
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.25, 1, 6), new THREE.MeshStandardMaterial({ color: 0x3a2c22 }), pts.length);
    const q = new THREE.Quaternion();
    pts.forEach((p, i) => {
      const s = 1.3 + r() * 1.3;
      crowns.setMatrixAt(i, mm.compose(new THREE.Vector3(p.x, s * 1.6 + 1.2, p.z), q, new THREE.Vector3(s, s * 1.15, s)));
      trunks.setMatrixAt(i, mm.compose(new THREE.Vector3(p.x, 1.2, p.z), q, new THREE.Vector3(1, 2.4, 1)));
    });
    this.scene.add(crowns, trunks);
  }

  private buildNeighbours() {
    const tex = cityTexture();
    this.disposables.push(tex);
    this.cityMat = new THREE.MeshStandardMaterial({ color: 0x9a9286, roughness: 0.8, map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x3a3a3e, roughness: 0.9 });
    const r = rng(23);
    for (let i = 0; i < 110; i++) {
      const a = r() * Math.PI * 2;
      const d = 95 + r() * 520;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (Math.abs(z - 48) < 16 || Math.abs(z + 52) < 14 || Math.abs(x - 70) < 14 || Math.abs(x + 72) < 14) continue;
      const w = 12 + r() * 22;
      const dd = 10 + r() * 18;
      const h = r() < 0.15 ? 26 + r() * 30 : 6 + r() * 16;
      const g = new THREE.BoxGeometry(w, h, dd);
      // windows repeat with the building's size
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (w / 8), uv.getY(k) * (h / 6));
      const m = new THREE.Mesh(g, [this.cityMat, this.cityMat, roof, roof, this.cityMat, this.cityMat]);
      m.position.set(x, h / 2, z);
      m.rotation.y = Math.round(r() * 3) * (Math.PI / 2) + (r() - 0.5) * 0.2;
      this.scene.add(m);
    }
  }

  private buildTower() {
    const stone = new THREE.MeshStandardMaterial({ color: 0xd8c9b0, roughness: 0.7 });
    const stoneDark = new THREE.MeshStandardMaterial({ color: 0xb7a58a, roughness: 0.75 });
    const rail = new THREE.MeshStandardMaterial({ color: 0xa8c4d4, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const texLong = facadeTexture(16, 101);
    const texShort = facadeTexture(10, 202);
    this.disposables.push(texLong, texShort);
    const glassFor = (t: THREE.Texture) => {
      const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.22, metalness: 0.35, envMapIntensity: 1.4 });
      this.glassMats.push(m);
      return m;
    };
    const glassLong = glassFor(texLong);
    const glassShort = glassFor(texShort);

    // lobby / podium
    this.lobbyMat = new THREE.MeshStandardMaterial({ color: 0x3a2b20, emissive: 0xffc98f, emissiveIntensity: 0.9, roughness: 0.2 });
    const lobby = new THREE.Mesh(new THREE.BoxGeometry(W - 2, LOBBY - 0.4, D - 2), this.lobbyMat);
    lobby.position.y = LOBBY / 2;
    const podiumRoof = new THREE.Mesh(new THREE.BoxGeometry(W + 10, 0.6, D + 8), stone);
    podiumRoof.position.y = LOBBY - 0.3;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 6), stoneDark);
    canopy.position.set(0, 4.2, D / 2 + 3);
    this.scene.add(lobby, podiumRoof, canopy);
    for (const x of [-W / 2 - 2, W / 2 + 2])
      for (const z of [-D / 2 - 1, D / 2 + 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, LOBBY, 1.2), stone);
        p.position.set(x, LOBBY / 2, z);
        this.scene.add(p);
      }

    const slabG = new THREE.BoxGeometry(W + 0.8, 0.38, D + 0.8);
    const balG = new THREE.BoxGeometry(7.2, 0.26, 2);
    const railG = new THREE.PlaneGeometry(7.2, 1.1);
    const finG = new THREE.BoxGeometry(0.34, FH, 0.6);
    const finPos: [number, number][] = [];
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 4) finPos.push([x, D / 2 + 0.3], [x, -D / 2 - 0.3]);
    for (let z = -D / 2 + 4; z <= D / 2 - 3.99; z += 4) finPos.push([W / 2 + 0.3, z], [-W / 2 - 0.3, z]);
    const glowMat = () =>
      new THREE.MeshBasicMaterial({ color: 0xffc77d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const edgeG = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 1.4, FH - 0.05, D + 1.4));
    const glowG = new THREE.BoxGeometry(W + 1.4, FH - 0.05, D + 1.4);
    const mm = new THREE.Matrix4();

    for (let f = 1; f <= F; f++) {
      const g = new THREE.Group();
      g.position.y = floorY(f);
      const slab = new THREE.Mesh(slabG, stone);
      slab.position.y = 0.19;
      g.add(slab);
      const h = FH - 0.38;
      const yc = 0.38 + h / 2;
      const front = new THREE.Mesh(bandPlane(W - 0.6, h, f), glassLong);
      front.position.set(0, yc, D / 2 - 0.2);
      const back = new THREE.Mesh(bandPlane(W - 0.6, h, F + 1 - f), glassLong);
      back.position.set(0, yc, -D / 2 + 0.2);
      back.rotation.y = Math.PI;
      const right = new THREE.Mesh(bandPlane(D - 0.6, h, f), glassShort);
      right.position.set(W / 2 - 0.2, yc, 0);
      right.rotation.y = Math.PI / 2;
      const left = new THREE.Mesh(bandPlane(D - 0.6, h, F + 1 - f), glassShort);
      left.position.set(-W / 2 + 0.2, yc, 0);
      left.rotation.y = -Math.PI / 2;
      g.add(front, back, right, left);

      // balconies off each living room, front and back
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const b = new THREE.Mesh(balG, stone);
          b.position.set(sx * 11.6, 0.13, sz * (D / 2 + 1.4));
          const rl = new THREE.Mesh(railG, rail);
          rl.position.set(sx * 11.6, 0.8, sz * (D / 2 + 2.35));
          g.add(b, rl);
        }

      const fins = new THREE.InstancedMesh(finG, stoneDark, finPos.length);
      finPos.forEach(([x, z], i) => fins.setMatrixAt(i, mm.makeTranslation(x, FH / 2, z)));
      g.add(fins);

      const glow = new THREE.Mesh(glowG, glowMat());
      glow.position.y = FH / 2;
      glow.userData.floor = f;
      const edge = new THREE.LineSegments(edgeG, new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthWrite: false }));
      edge.position.y = FH / 2;
      g.add(glow, edge);

      this.scene.add(g);
      const skin = g.children.filter((o) => o !== slab && o !== glow && o !== edge);
      this.floors.push({ f, group: g, glass: [front, back, right, left], skin, glow, edge, lift: 0, liftTo: 0, glowNow: 0 });
    }

    // roof and crown: a slim lit frame above the core
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.6, D + 0.8), stone);
    roof.position.y = 0.3;
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 1.2, D + 0.8), stoneDark);
    parapet.scale.set(1, 1, 1);
    parapet.position.y = 1.1;
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xd8c9b0, emissive: 0xffbf7a, emissiveIntensity: 0.25, roughness: 0.6 });
    const pyl = new THREE.BoxGeometry(1.1, 12, 1.1);
    for (const x of [-5, 5]) {
      const p = new THREE.Mesh(pyl, crownMat);
      p.position.set(x, 6, 0);
      this.crown.add(p);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.1, 1.1, 1.1), crownMat);
    beam.position.y = 12;
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x2a2119, emissive: 0xffc98f, emissiveIntensity: 0.9 }));
    lantern.position.y = 2.4;
    this.crown.add(roof, parapet, beam, lantern);
    this.crown.position.y = TOP;
    this.scene.add(this.crown);
  }

  /* ── interior of one floor ─────────────────────────────────────── */
  private buildInterior(f: number) {
    this.clearInterior();
    const g = new THREE.Group();
    g.position.y = floorY(f) + 0.38;
    const M = {
      wall: new THREE.MeshStandardMaterial({ color: 0xf1ece4, roughness: 0.9 }),
      wallTop: new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.9 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xa27b55, roughness: 0.65 }),
      tile: new THREE.MeshStandardMaterial({ color: 0xd7d3cb, roughness: 0.5 }),
      stone: new THREE.MeshStandardMaterial({ color: 0xbdb6aa, roughness: 0.8 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0xe6dccb, roughness: 1 }),
      fabric2: new THREE.MeshStandardMaterial({ color: 0x9b6a4b, roughness: 1 }),
      linen: new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.6 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.35, metalness: 0.6 }),
      rug: new THREE.MeshStandardMaterial({ color: 0xb59f84, roughness: 1 }),
      plant: new THREE.MeshStandardMaterial({ color: 0x4b6b43, roughness: 1, flatShading: true }),
      white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xb9d4e3, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xffd9a8 }),
    };
    const mats: THREE.Material[] = Object.values(M);
    const geos: THREE.BufferGeometry[] = [];
    const box = (parent: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      const geo = new THREE.BoxGeometry(sx, sy, sz);
      geos.push(geo);
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y + sy / 2, z);
      parent.add(mesh);
      return mesh;
    };

    // core and corridor
    box(g, M.stone, 0, -0.02, 0, W - 0.2, 0.04, CZ * 2);
    box(g, M.stone, 0, -0.02, 0, CX * 2, 0.04, D - 0.4);
    const core = box(g, M.wallTop, 0, 0, -5.6, CX * 2 - 0.6, 2.9, 7.4);
    core.material = new THREE.MeshStandardMaterial({ color: 0x8e877c, roughness: 0.9 });
    mats.push(core.material as THREE.Material);
    box(g, M.metal, -1.2, 0, -1.88, 1.6, 2.3, 0.1);
    box(g, M.metal, 1.2, 0, -1.88, 1.6, 2.3, 0.1);
    const stair = box(g, M.stone, 0, 0, 5.6, CX * 2 - 0.6, 1.4, 7.4);
    stair.material = core.material;

    const WH = 1.55; // cut-away wall height
    const T = 0.12;
    this.units = [];
    for (const code of HOME_CODES) {
      const home = getHome(code);
      const [sx, sz] = QUARTER[code];
      const unit = new THREE.Group();
      g.add(unit);
      // unit coords → world (x, z)
      const X = (u: number) => sx * (CX + u * UW);
      const Z = (v: number) => sz * (CZ + v * UD);
      const rect = (u0: number, u1: number, v0: number, v1: number) => {
        const xa = X(u0), xb = X(u1), za = Z(v0), zb = Z(v1);
        return { x: (xa + xb) / 2, z: (za + zb) / 2, w: Math.abs(xb - xa), d: Math.abs(zb - za) };
      };
      // place a box by room-relative coords (a along u, b along v) and size in metres along u, v
      const put = (room: Room, m: THREE.Material, a: number, b: number, su: number, sv: number, h: number, y = 0) => {
        const x = X(room.u0 + a * (room.u1 - room.u0));
        const z = Z(room.v0 + b * (room.v1 - room.v0));
        return box(unit, m, x, y, z, su, h, sv);
      };

      const layout = home.bhk === "4 BHK" ? LAYOUT_4 : LAYOUT_3;
      for (const room of layout) {
        const r = rect(room.u0, room.u1, room.v0, room.v1);
        // floor finish
        const floorMat = room.kind === "bath" || room.kind === "kitchen" ? M.tile : M.wood;
        box(unit, floorMat, r.x, 0, r.z, r.w - 0.02, 0.03, r.d - 0.02);
        // walls: solid inside, glass on the façade (v = 1) and the end wall (u = 1)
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
          // inset each room's walls slightly so neighbours read as one thicker wall
          const inset = (v: number) => v - Math.sign(v - (e.along === "x" ? r.z : r.x)) * T * 0.5;
          const fixed = inset(e.fixed);
          const segs: [number, number][] = [];
          if (e.door && hi - lo > 2) {
            const mid = (lo + hi) / 2;
            segs.push([lo, mid - 0.5], [mid + 0.5, hi]);
          } else segs.push([lo, hi]);
          for (const [a, b] of segs) {
            const len = b - a;
            const c = (a + b) / 2;
            const h = e.facade ? 2.9 : WH;
            const m = e.facade ? M.glass : M.wall;
            if (e.along === "x") box(unit, m, c, 0, fixed, len, h, e.facade ? 0.04 : T);
            else box(unit, m, fixed, 0, c, e.facade ? 0.04 : T, h, len);
            if (!e.facade) {
              if (e.along === "x") box(unit, M.wallTop, c, h, fixed, len, 0.02, T);
              else box(unit, M.wallTop, fixed, h, c, T, 0.02, len);
            }
          }
        }
        this.furnish(room, put, M);
      }

      // balcony on the living room's façade
      const lv = layout.find((r) => r.kind === "living")!;
      const lr = rect(lv.u0 + 0.05, lv.u1 - 0.02, 1, 1);
      box(unit, M.stone, lr.x, -0.1, sz * (D / 2 + 1), lr.w, 0.1, 2);
      box(unit, M.dark, lr.x - sx * 1.2, 0, sz * (D / 2 + 1.1), 0.7, 0.75, 0.7);
      box(unit, M.fabric, lr.x + sx * 0.2, 0, sz * (D / 2 + 1.1), 0.6, 0.45, 0.6);

      // hover tint, outline, hit volume, light
      const whole = rect(0, 1, 0, 1);
      const tintMat = new THREE.MeshBasicMaterial({ color: home.tint, transparent: true, opacity: 0, depthWrite: false });
      mats.push(tintMat);
      const tint = box(unit, tintMat, whole.x, 0.035, whole.z, whole.w - 0.1, 0.01, whole.d - 0.1);
      const pts = [
        new THREE.Vector3(X(0), 0.06, Z(0)),
        new THREE.Vector3(X(1), 0.06, Z(0)),
        new THREE.Vector3(X(1), 0.06, Z(1)),
        new THREE.Vector3(X(0), 0.06, Z(1)),
      ];
      const og = new THREE.BufferGeometry().setFromPoints(pts);
      geos.push(og);
      const om = new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0 });
      mats.push(om);
      const outline = new THREE.LineLoop(og, om);
      unit.add(outline);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      mats.push(hitMat);
      const hit = box(unit, hitMat, whole.x, 0, whole.z, whole.w, 2.4, whole.d);
      hit.userData.home = code;

      const light = new THREE.PointLight(0xffc790, 0, 16, 1.6);
      light.position.set(X(0.72), 2.6, Z(0.68));
      unit.add(light);

      const label = document.createElement("button");
      label.type = "button";
      label.className = "ev3-pin";
      label.toggleAttribute("data-sold", isSold(f, code));
      label.innerHTML = `<b>${code}</b><span>${home.bhk}${isSold(f, code) ? " · Sold" : ""}</span>`;
      label.setAttribute("aria-label", `Home ${code}, ${home.bhk}, ${home.side}${isSold(f, code) ? ", sold" : ""}`);
      label.addEventListener("pointerenter", () => this.cb.onHoverHome(code));
      label.addEventListener("pointerleave", () => this.cb.onHoverHome(null));
      label.addEventListener("click", () => this.cb.onPickHome(code));
      this.labels.appendChild(label);

      this.units.push({ code, hit, tint, outline, light, center: new THREE.Vector3(whole.x, floorY(f) + 0.38, whole.z), label, hot: 0 });
    }

    this.scene.add(g);
    this.interior = g;
    this.interiorTrash = { geos, mats };
    this.setEvening(this.evening);
  }
  private interiorTrash: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] } | null = null;

  private furnish(
    room: Room,
    put: (room: Room, m: THREE.Material, a: number, b: number, su: number, sv: number, h: number, y?: number) => THREE.Mesh,
    M: Record<string, THREE.Material>,
  ) {
    switch (room.kind) {
      case "living": {
        put(room, M.rug, 0.42, 0.55, 3.4, 2.6, 0.02);
        put(room, M.fabric, 0.42, 0.3, 3, 0.95, 0.42); // sofa seat
        put(room, M.fabric, 0.42, 0.18, 3, 0.22, 0.82); // sofa back
        put(room, M.fabric, 0.14, 0.45, 0.95, 1.7, 0.42); // chaise
        put(room, M.fabric2, 0.3, 0.3, 0.45, 0.25, 0.58, 0.42); // cushion
        put(room, M.dark, 0.42, 0.58, 1.3, 0.75, 0.38); // coffee table
        put(room, M.wood, 0.84, 0.35, 1, 2, 0.06, 0.72); // dining top
        put(room, M.dark, 0.84, 0.35, 0.12, 1.6, 0.72); // dining base
        for (const b of [0.2, 0.35, 0.5]) {
          put(room, M.fabric2, 0.75, b, 0.45, 0.45, 0.46);
          put(room, M.fabric2, 0.93, b, 0.45, 0.45, 0.46);
        }
        put(room, M.dark, 0.94, 0.86, 0.5, 0.5, 0.45); // planter
        put(room, M.plant, 0.94, 0.86, 0.9, 0.9, 1, 0.45);
        put(room, M.metal, 0.06, 0.12, 0.08, 0.08, 1.6); // floor lamp
        put(room, M.lamp, 0.06, 0.12, 0.42, 0.42, 0.28, 1.5);
        put(room, M.dark, 0.42, 0.04, 2.4, 0.4, 0.5); // console
        break;
      }
      case "master":
      case "bed": {
        const big = room.kind === "master";
        const bw = big ? 2 : 1.7;
        put(room, M.linen, 0.5, 0.5, bw, 2.1, 0.5);
        put(room, M.fabric2, 0.5, 0.62, bw + 0.02, 0.7, 0.04, 0.5); // throw
        put(room, M.dark, 0.5, 0.2, bw + 0.2, 0.14, 1.05); // headboard
        put(room, M.white, 0.38, 0.27, 0.6, 0.35, 0.16, 0.5);
        put(room, M.white, 0.62, 0.27, 0.6, 0.35, 0.16, 0.5);
        put(room, M.wood, 0.5 - bw / 7, 0.18, 0.5, 0.45, 0.5);
        put(room, M.wood, 0.5 + bw / 7, 0.18, 0.5, 0.45, 0.5);
        put(room, M.lamp, 0.5 - bw / 7, 0.18, 0.22, 0.22, 0.25, 0.5);
        put(room, M.wood, 0.5, 0.94, 2.2, 0.6, 1.4); // wardrobe
        if (big) put(room, M.fabric, 0.86, 0.72, 0.8, 0.8, 0.45);
        break;
      }
      case "study": {
        put(room, M.wood, 0.5, 0.14, 1.6, 0.7, 0.05, 0.72);
        put(room, M.dark, 0.5, 0.28, 0.5, 0.5, 0.48);
        put(room, M.linen, 0.5, 0.7, 1, 2, 0.45);
        put(room, M.wood, 0.1, 0.5, 0.35, 2.2, 1.4);
        break;
      }
      case "kitchen": {
        put(room, M.white, 0.5, 0.1, 3, 0.62, 0.9); // counter
        put(room, M.stone, 0.5, 0.1, 3, 0.66, 0.04, 0.9);
        put(room, M.white, 0.1, 0.5, 0.62, 2.4, 0.9);
        put(room, M.dark, 0.55, 0.55, 1.6, 0.9, 0.92); // island
        put(room, M.stone, 0.55, 0.55, 1.7, 0.98, 0.04, 0.92);
        put(room, M.metal, 0.88, 0.1, 0.8, 0.7, 1.9); // fridge
        put(room, M.lamp, 0.55, 0.55, 0.3, 0.3, 0.2, 1.55);
        break;
      }
      case "bath": {
        put(room, M.white, 0.5, 0.8, 1.7, 0.8, 0.55); // tub
        put(room, M.tile, 0.5, 0.8, 1.5, 0.6, 0.02, 0.56);
        put(room, M.dark, 0.2, 0.15, 1.1, 0.5, 0.85); // vanity
        put(room, M.white, 0.2, 0.15, 0.5, 0.35, 0.08, 0.85);
        put(room, M.white, 0.8, 0.18, 0.4, 0.6, 0.42);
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
    if (this.interiorTrash) {
      this.interiorTrash.geos.forEach((g) => g.dispose());
      this.interiorTrash.mats.forEach((m) => m.dispose());
      this.interiorTrash = null;
    }
  }

  /* ── views ─────────────────────────────────────────────────────── */
  setView(v: View) {
    const prev = this.view;
    this.view = { ...v };
    const floorChanged = v.floor !== prev.floor;

    if (v.mode === "tower") {
      this.clearInterior();
      for (const r of this.floors) {
        r.liftTo = 0;
        r.skin.forEach((m) => (m.visible = true));
      }
      this.frameTower(false);
    } else {
      if (!this.interior || floorChanged || prev.mode === "tower") this.buildInterior(v.floor);
      for (const r of this.floors) {
        r.liftTo = r.f > v.floor ? 80 + (r.f - v.floor) * 6 : 0;
        r.skin.forEach((m) => (m.visible = r.f !== v.floor));
      }
      if (v.mode === "floor") this.frameFloor(v.floor);
      else if (v.home) this.frameHome(v.floor, v.home);
    }
    this.applyLimits();
  }

  private applyLimits() {
    const c = this.controls;
    const tower = this.view.mode === "tower";
    c.enableZoom = !tower;
    if (tower) {
      c.minPolarAngle = 0.95;
      c.maxPolarAngle = 1.72;
      c.minDistance = 40;
      c.maxDistance = 400;
    } else if (this.view.mode === "floor") {
      c.minPolarAngle = 0.12;
      c.maxPolarAngle = 1.15;
      c.minDistance = 22;
      c.maxDistance = 120;
    } else {
      c.minPolarAngle = 0.2;
      c.maxPolarAngle = 1.32;
      c.minDistance = 6;
      c.maxDistance = 60;
    }
    // vertical page scroll stays with the browser over the tower; floors and homes take every gesture
    this.renderer.domElement.style.touchAction = tower ? "pan-y" : "none";
  }

  /** how much further back to stand so the frame fits above a bottom sheet */
  private fit() {
    const h = this.host.clientHeight || 1;
    return h / Math.max(h * 0.4, h - this.insets.bottom);
  }

  private towerDistance() {
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(this.camera.aspect, 0.3);
    const tall = (TOP + 34) / 2 / Math.tan(fov / 2);
    const wide = (W + 22) / 2 / (Math.tan(fov / 2) * aspect);
    return Math.max(tall, wide) * 1.05 * this.fit();
  }

  private frameTower(instant: boolean) {
    const t = new THREE.Vector3(0, (TOP + 12) / 2, 0);
    // keep the current bearing around the tower, at the tower's own distance and a low eye
    const dir = this.camera.position.clone().sub(this.controls.target).setY(0);
    if (dir.lengthSq() < 1) dir.set(0.55, 0, 0.83);
    dir.normalize();
    const dist = this.towerDistance();
    const p = t.clone().addScaledVector(dir, dist * 0.98).setY(t.y - dist * 0.05);
    this.flyTo(p, t, instant ? 0 : 1.6);
  }

  private frameFloor(f: number) {
    const y = floorY(f);
    const t = new THREE.Vector3(0, y, 0);
    const dir = this.camera.position.clone().sub(this.controls.target).setY(0);
    if (dir.lengthSq() < 1) dir.set(0.6, 0, 0.8);
    dir.normalize();
    const portrait = this.camera.aspect < 0.9;
    const dist = (portrait ? 110 : 82) * this.fit();
    const p = t.clone().addScaledVector(dir, dist * 0.6).setY(y + dist * 0.8);
    this.flyTo(p, t, 1.9);
  }

  private frameHome(f: number, code: HomeCode) {
    const [sx, sz] = QUARTER[code];
    const y = floorY(f) + 0.4;
    const c = new THREE.Vector3(sx * (CX + UW * 0.55), y, sz * (CZ + UD * 0.55));
    const out = new THREE.Vector3(sx * 0.55, 0, sz * 1).normalize();
    const portrait = this.camera.aspect < 0.9;
    const dist = (portrait ? 36 : 27) * this.fit();
    const p = c.clone().addScaledVector(out, dist * 0.62).setY(y + dist * 0.72);
    this.flyTo(p, c.clone().setY(y + 0.4), 1.7);
  }

  private flyTo(p: THREE.Vector3, t: THREE.Vector3, dur: number) {
    if (this.reduced || dur === 0) {
      this.camera.position.copy(p);
      this.controls.target.copy(t);
      this.tween = null;
      this.controls.update();
      return;
    }
    this.tween = { p0: this.camera.position.clone(), p1: p, t0: this.controls.target.clone(), t1: t, start: this.clock.getElapsedTime(), dur };
  }

  /* ── state from the panel ─────────────────────────────────────── */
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
    // the opening shot is framed before the panel is measured; frame it again once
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
    eveCol("top", t, u.top.value);
    eveCol("mid", t, u.mid.value);
    eveCol("low", t, u.low.value);
    eveCol("sun", t, u.sunCol.value);
    u.sunDir.value.set(-1, 0.09 - t * 0.16, -0.35).normalize();
    u.stars.value = THREE.MathUtils.smoothstep(t, 0.6, 1);
    eveCol("fog", t, (this.scene.fog as THREE.Fog).color);
    eveCol("sun", t, this.sun.color);
    this.sun.intensity = THREE.MathUtils.lerp(2.6, 0.05, Math.min(1, t * 1.2));
    this.sun.position.set(-300, 60 - t * 80, -110);
    this.hemi.intensity = THREE.MathUtils.lerp(1.0, 0.22, t);
    this.hemi.color.copy(eveCol("mid", t, this.tmpC)).lerp(new THREE.Color(0xffffff), 0.4);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.55, 0.12, t);
    const lit = THREE.MathUtils.lerp(0.35, 1.7, THREE.MathUtils.smoothstep(t, 0.1, 0.9));
    this.glassMats.forEach((m) => (m.emissiveIntensity = lit));
    this.cityMat.emissiveIntensity = lit * 0.75;
    this.lobbyMat.emissiveIntensity = lit * 0.8;
    this.lampMat.color.setRGB(1, 0.76, 0.48).multiplyScalar(THREE.MathUtils.lerp(0.35, 1.6, t));
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.05, 0.95, t);
    for (const u2 of this.units) u2.light.intensity = THREE.MathUtils.lerp(2, 14, THREE.MathUtils.smoothstep(t, 0.15, 0.9));
  }

  /* ── pointer ─────────────────────────────────────────────────── */
  private pick(e: PointerEvent): THREE.Intersection | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    if (this.view.mode === "tower") {
      const hits = this.ray.intersectObjects(this.floors.map((r) => r.glow), false);
      return hits[0] ?? null;
    }
    const hits = this.ray.intersectObjects(
      this.units.map((u) => u.hit),
      false,
    );
    return hits[0] ?? null;
  }

  private onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.tween) return;
    if (e.buttons) return;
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
      // a tap on touch shows the floor first; a second tap on the same floor opens it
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
    this.camera.aspect = w / h;
    // shift the picture right of the side panel and above a bottom sheet
    const ox = -this.insets.left * 0.5;
    const oy = this.insets.bottom * 0.5;
    if (ox || oy) this.camera.setViewOffset(w, h, ox, oy, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const now = this.clock.getElapsedTime();

    if (this.tween) {
      const k = Math.min(1, (now - this.tween.start) / this.tween.dur);
      const e = ease(k);
      // arc the path a little so long flights swing rather than slide
      this.camera.position.lerpVectors(this.tween.p0, this.tween.p1, e);
      this.camera.position.y += Math.sin(Math.PI * e) * Math.min(18, this.tween.p0.distanceTo(this.tween.p1) * 0.12);
      this.controls.target.lerpVectors(this.tween.t0, this.tween.t1, e);
      if (k >= 1) this.tween = null;
      this.controls.enabled = !this.tween;
    }
    this.controls.autoRotate = this.view.mode === "tower" && !this.reduced && this.hoverFloor === null && now > this.idleUntil;

    // floors lift away above the open floor, one after another
    for (const r of this.floors) {
      const k = r.liftTo > r.lift ? 2.2 + (r.f - this.view.floor) * 0.05 : 4.5;
      r.lift = this.reduced ? r.liftTo : damp(r.lift, r.liftTo, k, dt);
      r.group.position.y = floorY(r.f) + r.lift;
      r.group.visible = r.lift < 70;
      const target = this.view.mode === "tower" ? (r.f === this.hoverFloor ? 1 : 0) : 0;
      r.glowNow = damp(r.glowNow, target, 10, dt);
      (r.glow.material as THREE.MeshBasicMaterial).opacity = r.glowNow * (0.42 + Math.sin(now * 3) * 0.05);
      (r.edge.material as THREE.LineBasicMaterial).opacity = r.glowNow * 0.95;
    }
    const topLift = this.floors[F - 1].lift;
    this.crown.position.y = TOP + topLift;
    this.crown.visible = topLift < 70;

    // homes: hover tint and outline, labels follow the screen
    const rect = this.host.getBoundingClientRect();
    for (const u of this.units) {
      const want = this.view.mode === "home" ? (u.code === this.view.home ? 0.35 : 0) : u.code === this.hoverHome ? 1 : 0;
      u.hot = damp(u.hot, want, 10, dt);
      (u.tint.material as THREE.MeshBasicMaterial).opacity = u.hot * 0.38;
      (u.outline.material as THREE.LineBasicMaterial).opacity = Math.max(u.hot, this.view.mode === "floor" ? 0.25 : 0);
      this.tmp.copy(u.center).setY(u.center.y + 2.6).project(this.camera);
      const show = this.view.mode === "floor" && !this.tween && this.tmp.z < 1;
      const tx = Math.round(((this.tmp.x + 1) / 2) * rect.width);
      const ty = Math.round(((1 - this.tmp.y) / 2) * rect.height);
      const tf = `translate(${tx}px, ${ty}px) translate(-50%, -100%)`;
      if (u.label.style.transform !== tf) u.label.style.transform = tf;
      u.label.toggleAttribute("data-on", show);
      u.label.toggleAttribute("data-hot", u.code === this.hoverHome);
      u.label.tabIndex = show ? 0 : -1;
    }

    // during a flight the camera follows the tween; the controls' limits would pull it off course
    if (this.tween) this.camera.lookAt(this.controls.target);
    else this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener("pointermove", this.onMove);
    el.removeEventListener("pointerdown", this.onDown);
    el.removeEventListener("pointerup", this.onUp);
    el.removeEventListener("pointerleave", this.onLeave);
    this.controls.dispose();
    this.clearInterior();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    el.remove();
  }
}
