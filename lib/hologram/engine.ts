/**
 * Hologram engine: one THREE.Points, one ShaderMaterial, one draw call.
 *
 * Owned here (never by React):
 *  - render loop, paused when the hero is off-screen or the tab is hidden
 *  - scroll-driven camera (progress 0 = plan, 1 = elevation)
 *  - pointer trail for GPU dispersion
 *  - adaptive quality (drawRange + DPR)
 *
 * React talks to it through setProgress() and the onFrame callback, which
 * writes label positions straight to DOM nodes.
 */

import * as THREE from "three";
import { buildVidhanSabha } from "./vidhanSabha";
import { fragmentShader, TRAIL, vertexShader } from "./shaders";
import { isSoftwareRenderer, TIERS, type TierConfig } from "./perf";

export interface FrameState {
  progress: number;
  elevationDeg: number;
  points: number;
  tier: string;
  project: (key: string) => { x: number; y: number; behind: boolean } | null;
}

export interface HologramOptions {
  canvas: HTMLCanvasElement;
  /** element whose visibility gates rendering */
  observe: HTMLElement;
  config: TierConfig;
  reducedMotion: boolean;
  forcedTier: boolean;
  onFrame?: (s: FrameState) => void;
}

export interface Hologram {
  setProgress(p: number, immediate?: boolean): void;
  dispose(): void;
}

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Camera path. Four keys joined by one centripetal Catmull-Rom spline, so the
 * move is a single continuous flight:
 *   0     plan: high above the site, looking straight down
 *   0.28  aerial: a three-quarter drone view from the front right
 *   0.6   eye level from the road, looking up at the portico and dome
 *   1     at the main gate: the lens narrows and pushes in between the gate
 *         piers, the statue garden on the axis, the building beyond
 * A real lens (32–44°) gives true convergence; the old long lens flattened
 * the building into a model.
 */
type Key = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const KEY_T = [0, 0.28, 0.6, 1];
const KEYS: Record<"landscape" | "portrait", Key[]> = {
  landscape: [
    { pos: V(0, 640, 30), target: V(0, 0, 8), fov: 36 },
    { pos: V(150, 190, 300), target: V(-6, 6, 10), fov: 38 },
    { pos: V(40, 13, 236), target: V(-4, 16, 0), fov: 42 },
    { pos: V(5, 3.4, 207), target: V(0, 9, 60), fov: 32 },
  ],
  portrait: [
    { pos: V(0, 760, 40), target: V(0, 0, 10), fov: 46 },
    { pos: V(90, 230, 360), target: V(0, 10, 10), fov: 50 },
    { pos: V(0, 10, 224), target: V(0, 22, 0), fov: 52 },
    { pos: V(2, 3, 214), target: V(0, 10, 60), fov: 44 },
  ],
};
const PATHS = Object.fromEntries(
  Object.entries(KEYS).map(([k, keys]) => [
    k,
    {
      pos: new THREE.CatmullRomCurve3(keys.map((x) => x.pos), false, "centripetal"),
      target: new THREE.CatmullRomCurve3(keys.map((x) => x.target), false, "centripetal"),
    },
  ]),
) as Record<keyof typeof KEYS, { pos: THREE.CatmullRomCurve3; target: THREE.CatmullRomCurve3 }>;

/** Which segment of the flight e falls in, and how far along it (0..1). */
const segment = (e: number) => {
  let i = 0;
  while (i < KEY_T.length - 2 && e > KEY_T[i + 1]) i++;
  return { i, t: Math.min(1, Math.max(0, (e - KEY_T[i]) / (KEY_T[i + 1] - KEY_T[i]))) };
};

export function createHologram(opts: HologramOptions): Hologram {
  const { canvas, observe, reducedMotion, onFrame } = opts;
  let cfg = { ...opts.config };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  if (!opts.forcedTier && isSoftwareRenderer(renderer.getContext())) cfg = { ...cfg, ...TIERS.low, tier: "low" };
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 2, 4000);

  /* ── geometry ─────────────────────────────────────────────── */
  const model = buildVidhanSabha(cfg.density);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(model.positions, 3));
  geometry.setAttribute("aData", new THREE.BufferAttribute(model.data, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 1200);
  let drawn = Math.round(model.count * cfg.drawFraction);
  geometry.setDrawRange(0, drawn);

  const trail = Array.from({ length: TRAIL }, () => new THREE.Vector4(9, 9, 0, 0.12));
  const uniforms = {
    uTime: { value: 0 },
    uReveal: { value: reducedMotion ? 2 : 0 },
    uSize: { value: 0.32 },
    uMaxPx: { value: 4.4 },
    uScale: { value: 1 },
    uDpr: { value: 1 },
    uAspect: { value: 1 },
    uPush: { value: 0.2 },
    uFadeNear: { value: 300 },
    uFadeFar: { value: 900 },
    uMotion: { value: reducedMotion ? 0 : 1 },
    uTrail: { value: trail },
    uDeep: { value: new THREE.Color("#0c3f86") },
    uIce: { value: new THREE.Color("#d6f3ff") },
    uGain: { value: 1 },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  /* ── sizing ───────────────────────────────────────────────── */
  let width = 1;
  let height = 1;
  let dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr);
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    width = Math.max(1, r.width);
    height = Math.max(1, r.height);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    uniforms.uAspect.value = camera.aspect;
    uniforms.uDpr.value = dpr;
    // fewer points on screen → slightly brighter each, keeps overall exposure
    uniforms.uGain.value = THREE.MathUtils.clamp(Math.sqrt(52000 / Math.max(drawn, 1)) * 0.85, 0.75, 1.6);
    needsRender = true;
  };

  /* ── camera from progress ─────────────────────────────────── */
  let targetProgress = reducedMotion ? Math.acos(1 - 2 * KEY_T[2]) / Math.PI : 0; // reduced motion: the eye-level view
  let progress = targetProgress;
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const tmpTarget = new THREE.Vector3();

  const tmpPos = new THREE.Vector3();
  let clock = 0;

  const placeCamera = () => {
    const e = ease(progress);
    const orient = camera.aspect < 0.9 ? "portrait" : "landscape";
    const keys = KEYS[orient];
    const { i, t } = segment(e);
    const u = (i + t) / (keys.length - 1);
    PATHS[orient].pos.getPoint(u, tmpPos);
    PATHS[orient].target.getPoint(u, tmpTarget);
    const fov = lerp(keys[i].fov, keys[i + 1].fov, t * t * (3 - 2 * t));
    // 0 until the last stretch, then 1 at the gate: parallax and drift calm
    // down so the gate piers stay framed
    const gate = i === keys.length - 2 ? t : 0;
    const calm = 1 - 0.75 * gate;

    // cursor parallax + a slow drift so the final view never sits dead still
    const drift = reducedMotion ? 0 : Math.sin(clock * 0.11) * 5 * e * calm;
    tmpPos.x += (parallax.x * (6 + 10 * e) + drift) * calm;
    tmpPos.y += parallax.y * 3 * e * calm;

    camera.position.copy(tmpPos);
    camera.fov = fov;
    const dist = tmpPos.distanceTo(tmpTarget);
    camera.near = 1;
    camera.far = 2600;
    // keep the bottom band clear for the headline: lift the frame
    camera.setViewOffset(width, height, 0, height * lerp(0.02, camera.aspect < 0.9 ? 0.04 : 0.1, Math.min(1, e / KEY_T[2])), width, height);
    camera.updateProjectionMatrix();
    camera.lookAt(tmpTarget);

    uniforms.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
    // world-size points: larger from high up so the plan does not go dim;
    // at the gate smaller and capped lower, so the statue stays crisp
    uniforms.uSize.value = lerp(lerp(0.78, 0.32, Math.min(1, e / KEY_T[2])), 0.2, gate);
    uniforms.uMaxPx.value = lerp(4.4, 2.6, gate);
    // atmospheric depth: things beyond the building fade into the night
    uniforms.uFadeNear.value = dist * 1.1;
    uniforms.uFadeFar.value = dist * 3.2;
  };

  /* ── pointer trail ────────────────────────────────────────── */
  const RADIUS = 0.14;
  const samples: { x: number; y: number; born: number; gain: number }[] = [];
  const head = { x: 9, y: 9, inside: false, presence: 0, last: 0, vx: 0 };
  let lastSample = 0;
  const now = () => performance.now() / 1000;

  const toNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1), r };
  };

  const onMove = (e: PointerEvent) => {
    if (!cfg.interactive || reducedMotion) return;
    if (e.pointerType === "touch") return; // touch handled on pointerdown only
    const p = toNdc(e);
    const inside = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
    const t = now();
    if (inside && head.inside) {
      const speed = Math.hypot(p.x - head.x, p.y - head.y) / Math.max(t - head.last, 1 / 120);
      head.vx = lerp(head.vx, Math.min(speed, 6), 0.3);
    }
    head.x = p.x;
    head.y = p.y;
    head.inside = inside;
    head.last = t;
    parallax.tx = inside ? p.x : 0;
    parallax.ty = inside ? p.y : 0;
    if (inside && t - lastSample > 0.04) {
      samples.push({ x: p.x, y: p.y, born: t, gain: 0.6 + Math.min(head.vx, 4) * 0.12 });
      if (samples.length > TRAIL - 1) samples.shift();
      lastSample = t;
    }
    wake();
  };
  const onLeave = () => {
    head.inside = false;
    parallax.tx = parallax.ty = 0;
  };
  // touch: a tap disturbs the field once; never blocks scrolling
  const onDown = (e: PointerEvent) => {
    if (!cfg.interactive || reducedMotion || e.pointerType !== "touch") return;
    const p = toNdc(e);
    samples.push({ x: p.x, y: p.y, born: now(), gain: 1.3 });
    if (samples.length > TRAIL - 1) samples.shift();
    wake();
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  /** damped cosine: push out, slight elastic pull back, settle (~0.9 s) */
  const envelope = (age: number) => (age < 0 ? 0 : Math.exp(-4.4 * age) * Math.cos(5.4 * age));

  const updateTrail = (t: number, dt: number) => {
    head.presence = lerp(head.presence, head.inside ? 1 : 0, 1 - Math.exp(-dt * 10));
    head.vx *= Math.exp(-dt * 6);
    // slot 0: live cursor, a gentle constant clearing around the pointer
    trail[0].set(head.x, head.y, head.presence * (0.4 + head.vx * 0.1), RADIUS * 0.8);
    for (let i = 1; i < TRAIL; i++) {
      const s = samples[i - 1];
      if (!s) {
        trail[i].set(9, 9, 0, RADIUS);
        continue;
      }
      trail[i].set(s.x, s.y, envelope(t - s.born) * s.gain * 0.8, RADIUS);
    }
    while (samples.length && t - samples[0].born > 1.4) samples.shift();
    return head.presence > 0.01 || samples.length > 0;
  };

  /* ── labels ───────────────────────────────────────────────── */
  const v = new THREE.Vector3();
  const project = (key: string) => {
    const a = model.anchors[key];
    if (!a) return null;
    v.set(a[0], a[1], a[2]).project(camera);
    return { x: (v.x * 0.5 + 0.5) * width, y: (-v.y * 0.5 + 0.5) * height, behind: v.z > 1 };
  };

  /* ── loop ─────────────────────────────────────────────────── */
  let raf = 0;
  let running = false;
  let visible = true;
  let needsRender = true;
  let last = performance.now();
  const born = performance.now();
  const frameTimes: number[] = [];
  let downgrades = 0;

  const adapt = (dtMs: number) => {
    if (opts.forcedTier || reducedMotion) return;
    if (performance.now() - born < 2500) return; // ignore start-up hitches
    frameTimes.push(dtMs);
    if (frameTimes.length < 90) return;
    const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
    frameTimes.length = 0;
    if (avg > 26 && downgrades < 4) {
      downgrades++;
      drawn = Math.max(Math.round(model.count * 0.25), Math.round(drawn * 0.7));
      geometry.setDrawRange(0, drawn);
      dpr = Math.max(1, dpr - 0.25);
      resize();
    }
  };

  const frame = (ts: number) => {
    raf = 0;
    const dtMs = Math.min(100, ts - last);
    const dt = dtMs / 1000;
    last = ts;
    const t = (ts - born) / 1000;

    let animating = false;
    if (!reducedMotion) {
      uniforms.uTime.value = t;
      clock = t;
      if (uniforms.uReveal.value < 1.6) {
        uniforms.uReveal.value = Math.min(1.6, t / 1.5);
        animating = true;
      }
      const k = 1 - Math.exp(-dt * 7);
      progress += (targetProgress - progress) * k;
      if (Math.abs(targetProgress - progress) > 0.0005) animating = true;
      else progress = targetProgress;
      parallax.x += (parallax.tx - parallax.x) * (1 - Math.exp(-dt * 2.5));
      parallax.y += (parallax.ty - parallax.y) * (1 - Math.exp(-dt * 2.5));
      if (Math.abs(parallax.tx - parallax.x) + Math.abs(parallax.ty - parallax.y) > 0.002) animating = true;
      if (updateTrail(t, dt)) animating = true;
      animating = true; // ambient scan/twinkle keeps a low-cost loop while visible
    }

    placeCamera();
    renderer.render(scene, camera);
    needsRender = false;
    adapt(dtMs);

    onFrame?.({
      progress,
      elevationDeg: THREE.MathUtils.radToDeg(Math.asin(Math.max(-1, Math.min(1, (camera.position.y - tmpTarget.y) / Math.max(1, camera.position.distanceTo(tmpTarget)))))),
      points: drawn,
      tier: cfg.tier,
      project,
    });

    if (running && visible && !document.hidden && (animating || needsRender)) raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (!raf && running && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    },
    { rootMargin: "100px" },
  );
  io.observe(observe);
  const onVis = () => {
    if (!document.hidden) wake();
  };
  document.addEventListener("visibilitychange", onVis);

  // resize → re-render (also in reduced-motion mode, which renders on demand)
  const ro = new ResizeObserver(() => {
    resize();
    wake();
  });
  ro.observe(canvas);

  running = true;
  resize();
  wake();

  return {
    setProgress(p: number, immediate = false) {
      if (reducedMotion) return;
      targetProgress = Math.min(1, Math.max(0, p));
      if (immediate) progress = targetProgress;
      wake();
    },
    dispose() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
