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
import { buildVidhanSabha, MODEL_BOUNDS } from "./vidhanSabha";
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

/** Camera keyframes in spherical coordinates around a moving target. */
const CAM = {
  plan: { polar: 0.018, azimuth: 0, fov: 12, target: new THREE.Vector3(0, 0, MODEL_BOUNDS.plan.centerZ - 20) },
  elevation: { polar: 1.33, azimuth: -0.13, fov: 30, target: new THREE.Vector3(0, 24, 0) },
};

export function createHologram(opts: HologramOptions): Hologram {
  const { canvas, observe, reducedMotion, onFrame } = opts;
  let cfg = { ...opts.config };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  if (!opts.forcedTier && isSoftwareRenderer(renderer.getContext())) cfg = { ...cfg, ...TIERS.low, tier: "low" };
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAM.plan.fov, 1, 5, 6000);

  /* ── geometry ─────────────────────────────────────────────── */
  const model = buildVidhanSabha(cfg.density);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(model.positions, 3));
  geometry.setAttribute("aData", new THREE.BufferAttribute(model.data, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 20, 0), 400);
  let drawn = Math.round(model.count * cfg.drawFraction);
  geometry.setDrawRange(0, drawn);

  const trail = Array.from({ length: TRAIL }, () => new THREE.Vector4(9, 9, 0, 0.12));
  const uniforms = {
    uTime: { value: 0 },
    uReveal: { value: reducedMotion ? 2 : 0 },
    uSize: { value: 0.9 },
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
  let targetProgress = reducedMotion ? 0.82 : 0;
  let progress = targetProgress;
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const tmpTarget = new THREE.Vector3();

  const fitDistance = (fovDeg: number, w: number, h: number) => {
    const t = Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2);
    return Math.max(w / 2 / (t * camera.aspect), h / 2 / t);
  };

  const placeCamera = () => {
    const e = ease(progress);
    const portrait = camera.aspect < 1;
    // portrait: head-on and a little higher, so side walls stay edge-on
    const endPolar = portrait ? 1.2 : CAM.elevation.polar;
    const endAz = portrait ? 0 : CAM.elevation.azimuth;
    const polar = lerp(CAM.plan.polar, endPolar, e) + parallax.y * 0.01 * e;
    const az = lerp(CAM.plan.azimuth, endAz, e) + parallax.x * 0.02;
    // portrait: flatter lens so the long façade does not shear at the edges
    const fov = lerp(CAM.plan.fov, CAM.elevation.fov, e) * (portrait ? 0.7 : 1);
    tmpTarget.lerpVectors(CAM.plan.target, CAM.elevation.target, e);

    // plan: fit the site plan; elevation: fit the façade width
    // the model is framed into a band (BAND of the viewport height) so the
    // headline and project block at the bottom never sit on top of it
    const BAND = portrait ? 0.52 : 0.66;
    const planW = portrait ? 330 : MODEL_BOUNDS.plan.width;
    const planH = (portrait ? 330 : 280) / BAND;
    const elevW = portrait ? 330 : MODEL_BOUNDS.elevation.width * 1.06;
    const dPlan = fitDistance(fov, planW, planH) * 1.02;
    const dElev = fitDistance(fov, elevW, MODEL_BOUNDS.elevation.height * 3);
    const dist = lerp(dPlan, dElev, e);

    const sp = Math.sin(polar);
    camera.position.set(tmpTarget.x + dist * sp * Math.sin(az), tmpTarget.y + dist * Math.cos(polar), tmpTarget.z + dist * sp * Math.cos(az));
    camera.fov = fov;
    camera.near = Math.max(5, dist * 0.2);
    camera.far = dist * 4;
    // lift the frame: model centre sits at ~42% of the viewport height
    camera.setViewOffset(width, height, 0, height * 0.08, width, height);
    camera.updateProjectionMatrix();
    camera.lookAt(tmpTarget);

    uniforms.uScale.value = height / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
    uniforms.uFadeNear.value = dist * 0.85;
    uniforms.uFadeFar.value = dist * 1.9;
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
      elevationDeg: 90 - THREE.MathUtils.radToDeg(lerp(CAM.plan.polar, camera.aspect < 1 ? 1.2 : CAM.elevation.polar, ease(progress))),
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
