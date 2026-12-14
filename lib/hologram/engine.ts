/**
 * Hologram engine: one THREE.Points, one ShaderMaterial, one draw call.
 *
 * Owned here (never by React):
 *  - render loop, paused when the hero is off-screen or the tab is hidden
 *  - scroll-driven camera (progress 0 = plan, 1 = elevation)
 *  - cursor stroke for GPU dispersion (world-anchored, follows the camera)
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

  const trail = Array.from({ length: TRAIL }, () => new THREE.Vector4(9, 9, 0, 0.13));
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

  /* ── cursor stroke ─────────────────────────────────────────
   * The live cursor is followed by a smoothed head; behind it, its path is
   * laid down as marks in WORLD space (on the plane through the camera's
   * target), so the wake rides with the building when the camera flies on
   * scroll. A new mark is laid whenever the head has moved away from the
   * newest one on screen: by moving the mouse, or because the scene slid
   * under a still cursor. Marks only fade (no elastic overshoot), widen a
   * little as they age like a spreading wake, and taper towards the tail.
   */
  const RADIUS = 0.12;
  const PATH = TRAIL - 1;
  const SPACING = 0.018; // NDC, aspect-corrected
  type Mark = { p: THREE.Vector3; born: number; gain: number };
  const path: Mark[] = []; // newest first
  const pointer = { cx: 0, cy: 0, has: false, over: false, touch: false, burst: false };
  const head = { x: 0, y: 0, presence: 0, speed: 0 };
  const ray = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const tmpW = new THREE.Vector3();

  const ndcOf = () => {
    const r = canvas.getBoundingClientRect();
    const x = ((pointer.cx - r.left) / r.width) * 2 - 1;
    const y = -(((pointer.cy - r.top) / r.height) * 2 - 1);
    return { x, y, inside: Math.abs(x) <= 1 && Math.abs(y) <= 1 };
  };
  const toWorld = (x: number, y: number) => {
    ray.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    camera.getWorldDirection(fwd);
    const depth = tmpW.copy(tmpTarget).sub(camera.position).dot(fwd);
    return new THREE.Vector3().copy(camera.position).addScaledVector(ray, depth / Math.max(ray.dot(fwd), 1e-3));
  };

  const onMove = (e: PointerEvent) => {
    if (!cfg.interactive || reducedMotion) return;
    if (e.pointerType === "touch" && !pointer.touch) return;
    pointer.cx = e.clientX;
    pointer.cy = e.clientY;
    pointer.has = pointer.over = true;
    const p = ndcOf();
    parallax.tx = p.inside && e.pointerType !== "touch" ? p.x : 0;
    parallax.ty = p.inside && e.pointerType !== "touch" ? p.y : 0;
    wake();
  };
  const onLeave = () => {
    pointer.over = false;
    parallax.tx = parallax.ty = 0;
  };
  // touch: the finger parts the field while it is down (until the browser
  // takes the gesture for scrolling); a tap leaves one splash. Never blocks
  // scrolling.
  const onDown = (e: PointerEvent) => {
    if (!cfg.interactive || reducedMotion || e.pointerType !== "touch") return;
    pointer.cx = e.clientX;
    pointer.cy = e.clientY;
    pointer.has = pointer.over = pointer.touch = pointer.burst = true;
    head.presence = 0; // snap the head to the finger instead of sweeping over
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== "touch") return;
    pointer.touch = pointer.over = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  window.addEventListener("pointercancel", onUp, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);

  /** call after placeCamera(): marks are projected with this frame's camera */
  const updateTrail = (t: number, dt: number) => {
    const p = pointer.has ? ndcOf() : { x: 0, y: 0, inside: false };
    const active = pointer.over && p.inside;

    // head: a short exponential follow, fluid but never more than a frame or
    // two behind; snaps on (re)entry so it never sweeps across the screen
    if (head.presence < 0.02 && active) {
      head.x = p.x;
      head.y = p.y;
    }
    const k = 1 - Math.exp(-dt * 24);
    const px = head.x;
    const py = head.y;
    if (active) {
      head.x += (p.x - head.x) * k;
      head.y += (p.y - head.y) * k;
    }
    const v = Math.hypot((head.x - px) * camera.aspect, head.y - py) / Math.max(dt, 1 / 240);
    head.speed += (Math.min(v, 6) - head.speed) * (1 - Math.exp(-dt * 12));
    head.presence += ((active ? 1 : 0) - head.presence) * (1 - Math.exp(-dt * 8));

    // lay a new mark when the head has left the newest one behind on screen
    if (head.presence > 0.05 && active) {
      let far = true;
      if (path.length) {
        const n = tmpW.copy(path[0].p).project(camera);
        far = n.z > 1 || Math.hypot((n.x - head.x) * camera.aspect, n.y - head.y) > SPACING;
      }
      if (far || pointer.burst) {
        path.unshift({ p: toWorld(head.x, head.y), born: t, gain: pointer.burst ? 0.9 : 0.3 + Math.min(head.speed, 5) * 0.07 });
        pointer.burst = false;
        if (path.length > PATH) path.pop();
      }
    }
    while (path.length && t - path[path.length - 1].born > 1.6) path.pop();

    // slot 0: the live head, a gentle clearing that swells with speed
    const s = Math.min(head.speed, 5);
    trail[0].set(head.x, head.y, head.presence * (0.24 + s * 0.06), RADIUS * (0.85 + s * 0.08));
    let lx = head.x;
    let ly = head.y;
    for (let i = 1; i < TRAIL; i++) {
      const m = path[i - 1];
      if (m) {
        const n = tmpW.copy(m.p).project(camera);
        if (n.z <= 1) {
          const age = t - m.born;
          const taper = 1 - Math.pow((i - 1) / PATH, 2);
          trail[i].set(n.x, n.y, m.gain * Math.exp(-age * 2.6) * taper, RADIUS * (1 + Math.min(head.speed, 5) * 0.06 + age * 0.9));
          lx = n.x;
          ly = n.y;
          continue;
        }
      }
      // unused or behind the camera: collapse onto the last point, no strength
      trail[i].set(lx, ly, 0, RADIUS);
    }
    return head.presence > 0.01 || path.length > 0;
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
      animating = true; // ambient scan/twinkle keeps a low-cost loop while visible
    }

    placeCamera();
    if (!reducedMotion) updateTrail(t, dt);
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
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
