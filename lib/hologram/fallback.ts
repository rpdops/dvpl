/**
 * Static fallback: the same procedural point cloud, projected once onto a
 * 2D canvas from the final eye-level view. Used when WebGL is unavailable or the
 * context is lost. No three.js dependency.
 */
import { buildVidhanSabha } from "./vidhanSabha";

export function renderStaticCloud(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const { positions, data, count } = buildVidhanSabha(0.3);

  // the engine's eye-level view (engine.ts KEYS, third key): from the road
  const portrait = w / h < 0.9;
  const cam = portrait ? [0, 10, 224] : [40, 13, 236];
  const target = portrait ? [0, 22, 0] : [-4, 16, 0];
  const fov = portrait ? 52 : 42;
  // basis
  const f = norm([target[0] - cam[0], target[1] - cam[1], target[2] - cam[2]]);
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const focal = h / (2 * Math.tan((fov * Math.PI) / 360));

  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3] - cam[0];
    const y = positions[i * 3 + 1] - cam[1];
    const z = positions[i * 3 + 2] - cam[2];
    const zc = x * f[0] + y * f[1] + z * f[2];
    if (zc <= 1) continue;
    const sx = w / 2 + ((x * r[0] + y * r[1] + z * r[2]) / zc) * focal;
    const sy = h / 2 - ((x * u[0] + y * u[1] + z * u[2]) / zc) * focal;
    if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
    const it = data[i * 4 + 1];
    const kind = data[i * 4 + 2];
    const a = Math.min(1, 0.15 + it * 0.55) * (kind >= 4 ? 0.55 : 1);
    ctx.fillStyle = `rgba(${Math.round(60 + 150 * it)},${Math.round(150 + 90 * it)},255,${a})`;
    ctx.fillRect(sx, sy, 1.2, 1.2);
  }
}

function cross(a: number[], b: number[]) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a: number[]) {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
}
