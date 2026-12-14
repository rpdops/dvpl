/**
 * Visual test driver (no dependencies): launches a Chromium browser
 * headless, drives it over the DevTools protocol, saves screenshots to
 * test-shots/. Used to check the hero at real scroll positions, the cursor
 * dispersion, and frame times.
 *
 *   node scripts/shoot.mjs [url] [--mobile] [--hero]
 *
 * BROWSER env var overrides the binary (defaults to Brave or Chrome on macOS).
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const url = process.argv[2] ?? "http://localhost:3456/";
const mobile = process.argv.includes("--mobile");
const heroOnly = process.argv.includes("--hero");
const out = new URL("../test-shots/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const candidates = [
  process.env.BROWSER,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
].filter(Boolean);
const bin = candidates.find((c) => existsSync(c));
if (!bin) throw new Error("No Chromium browser found; set BROWSER");

const W = mobile ? 390 : 1600;
const H = mobile ? 844 : 900;
const port = 9333;
const proc = spawn(bin, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--hide-scrollbars",
  `--window-size=${W},${H}`,
  `--user-data-dir=/tmp/dvpl-shoot-${Date.now()}`,
  "about:blank",
]);

let ws;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const page = list.find((t) => t.type === "page");
    if (page) {
      ws = new WebSocket(page.webSocketDebuggerUrl);
      break;
    }
  } catch {}
  await sleep(250);
}
await new Promise((r) => ws.addEventListener("open", r, { once: true }));

let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res) => {
    const i = ++id;
    pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const evalJs = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${out}${name}.png`, Buffer.from(r.result.data, "base64"));
  console.log("saved", name);
};

await send("Page.enable");
await send("Runtime.enable");
if (mobile) await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
await send("Page.navigate", { url });
await sleep(3500);

const prefix = mobile ? "m-" : "d-";
const hero = await evalJs(`(() => { const h = document.querySelector('.hero'); return h ? h.offsetHeight - innerHeight : 0 })()`);
for (const p of heroOnly ? [0, 0.25, 0.5, 0.65, 0.8, 0.9, 1] : [0, 0.5, 1]) {
  await evalJs(`window.scrollTo(0, ${Math.round(hero * p)})`);
  await sleep(1400);
  await shot(`${prefix}scroll-${p}`);
}
if (heroOnly) {
  ws.close();
  proc.kill();
  process.exit(0);
}

if (!mobile) {
  // dispersion: sweep the cursor across the elevation view, shoot mid-gesture
  for (let i = 0; i <= 14; i++) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 560 + i * 32, y: 290 + Math.sin(i / 2) * 20 });
    await sleep(30);
  }
  await shot(`${prefix}disperse`);
  // hold still over the portico columns
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 800, y: 290 });
  await sleep(120);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 812, y: 294 });
  await sleep(250);
  await shot(`${prefix}disperse-hold`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1580, y: 120 });
  await sleep(1300);
  await shot(`${prefix}recovered`);

  // frame times over 3 s (software renderer: pessimistic)
  const fps = await evalJs(`new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / 3)); }; requestAnimationFrame(f); })`);
  console.log("fps (swiftshader)", fps);
}

// rest of the page, viewport by viewport
const total = await evalJs("document.documentElement.scrollHeight");
let k = 0;
for (let y = hero + H; y < total; y += H) {
  await evalJs(`window.scrollTo(0, ${y})`);
  await sleep(2600);
  await shot(`${prefix}page-${String(++k).padStart(2, "0")}`);
}

ws.close();
proc.kill();
process.exit(0);
