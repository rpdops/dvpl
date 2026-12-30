/**
 * Visual test driver (no dependencies): launches a Chromium browser
 * headless, drives it over the DevTools protocol, saves screenshots to
 * test-shots/. Used to check the hero at real scroll positions, the cursor
 * dispersion, and frame times.
 *
 *   node scripts/shoot.mjs [url] [--mobile] [--hero] [--cursor] [--nav] [--cities] [--at=selector] [--fling] [--wall] [--desk] [--team] [--over] [--type] [--trio] [--slider] [--menu] [--build] [--media] [--map] [--journey] [--filters]
 *
 * BROWSER env var overrides the binary (defaults to Brave or Chrome on macOS).
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const url = process.argv[2] ?? "http://localhost:3456/";
const mobile = process.argv.includes("--mobile");
const heroOnly = process.argv.includes("--hero");
const cursorOnly = process.argv.includes("--cursor");
const navOnly = process.argv.includes("--nav");
const citiesOnly = process.argv.includes("--cities");
const flingOnly = process.argv.includes("--fling");
// --at=<selector>: shoot that section at four points of its scroll (like --cities)
const atSel = process.argv.find((a) => a.startsWith("--at="))?.slice(5);
const out = new URL("../test-shots/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const candidates = [
  process.env.BROWSER,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
].filter(Boolean);
const bin = candidates.find((c) => existsSync(c));
if (!bin) throw new Error("No Chromium browser found; set BROWSER");

// --size=1280x720 tries another window
const size = process.argv.find((a) => a.startsWith("--size="))?.slice(7).split("x").map(Number);
const W = size?.[0] ?? (mobile ? 390 : 1600);
const H = size?.[1] ?? (mobile ? 844 : 900);
/**
 * The browser must never outlive this script. A crashed test once left one running overnight and drained the battery.
 * Covers a normal end, an uncaught error, Ctrl+C, termination and a hang (MAX_MIN minutes, 10 by default).
 * The small watcher covers the one case Node cannot: this script being force-killed.
 */
function guard(proc, dir) {
  process.once("exit", () => { proc.kill("SIGKILL"); if (dir) try { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} });
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(s, () => process.exit(1));
  setTimeout(() => { console.error("Time limit reached, closing the browser"); process.exit(1); }, (Number(process.env.MAX_MIN) || 10) * 60000).unref();
  spawn("/bin/sh", ["-c", `while kill -0 ${process.pid} && kill -0 ${proc.pid}; do sleep 2; done 2>/dev/null; kill -9 ${proc.pid} 2>/dev/null`], { detached: true, stdio: "ignore" }).unref();
}

const port = 9333;
const profile = `/tmp/dvpl-shoot-${Date.now()}`;
const proc = spawn(bin, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--hide-scrollbars",
  `--window-size=${W},${H}`,
  `--user-data-dir=${profile}`,
  "about:blank",
]);
guard(proc, profile);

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
// page errors and console errors, printed as they happen
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.method === "Runtime.exceptionThrown") console.log("PAGE ERROR", d.params.exceptionDetails?.exception?.description?.split("\n")[0]);
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") console.log("CONSOLE ERROR", d.params.args.map((a) => a.value ?? a.description).join(" ").slice(-900));
});
if (size) await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
if (mobile) await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
await send("Page.navigate", { url });
await sleep(3500);

const prefix = mobile ? "m-" : "d-";
const hero = await evalJs(`(() => { const h = document.querySelector('.hero__open'); return h ? h.offsetHeight - innerHeight : 0 })()`);
if (flingOnly) {
  // hard flings: to the footer in a few big jumps, then straight back up.
  // Nothing scrolled past may be left hidden, and what is on screen shows at once.
  const total = await evalJs("document.documentElement.scrollHeight");
  for (let y = hero; y < total; y += H * 3) {
    await evalJs(`window.scrollTo(0, ${y})`);
    await sleep(16);
  }
  await sleep(200);
  const mid = Math.round(hero + (total - hero) * 0.45);
  for (let y = total; y > mid; y -= H * 3) {
    await evalJs(`window.scrollTo(0, ${y})`);
    await sleep(16);
  }
  await evalJs(`window.scrollTo(0, ${mid})`);
  await sleep(150);
  const hidden = await evalJs(`[...document.querySelectorAll("[data-reveal]:not(.is-in)")].filter(el => el.getBoundingClientRect().top < innerHeight).length`);
  const shut = await evalJs(`[...document.querySelectorAll(".wgrid__pane")].filter(el => el.getBoundingClientRect().bottom < innerHeight && !/scale\\(1\\)/.test(el.style.transform)).length`);
  console.log("hidden above the fold after flings:", hidden, "· windows left shut:", shut);
  await shot(`${prefix}fling`);
  ws.close();
  proc.kill();
  process.exit(0);
}
if (citiesOnly || atSel) {
  // a section (the pinned city list by default) at four points of its scroll
  const box = await evalJs(`(() => { const s = document.querySelector(${JSON.stringify(atSel ?? ".cities")}); return s ? { top: s.getBoundingClientRect().top + scrollY, range: s.offsetHeight - innerHeight } : null })()`);
  for (const p of [0, 0.3, 0.6, 0.95]) {
    await evalJs(`window.scrollTo({ top: ${Math.round(box.top + box.range * p)}, behavior: "instant" })`);
    await sleep(atSel ? 2400 : 1200);
    await shot(`${prefix}${atSel ? "at" : "cities"}-${p}`);
  }
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--media")) {
  // /media/: front page, the doors opening, news, gallery filter and viewer, then reduced motion
  const to = (sel, off = 110) => evalJs(`window.scrollTo({ top: document.querySelector("${sel}").getBoundingClientRect().top + scrollY - ${off}, behavior: "instant" })`);
  const key = (k) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: { ArrowRight: 39, Escape: 27 }[k] });
  await shot(`${prefix}media-0`);
  const run = JSON.parse(await evalJs(`(() => { const b = document.querySelector(".doors"), s = b.firstElementChild; return JSON.stringify([b.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(s).top), b.offsetHeight - s.offsetHeight]) })()`));
  for (const [i, f] of [0, 0.35, 0.6, 0.95].entries()) {
    await evalJs(`window.scrollTo({ top: ${run[0]} + ${run[1]} * ${f}, behavior: "instant" })`);
    await sleep(1200);
    await shot(`${prefix}media-${i + 1}`);
    console.log("doors", f, await evalJs(`document.querySelector(".doors__stage").style.getPropertyValue("--swing")`));
  }
  await to("#md-news");
  await sleep(1500);
  await shot(`${prefix}media-5`);
  await to("#md-gal");
  await sleep(1500);
  await shot(`${prefix}media-6`);
  const pics = () => evalJs(`JSON.stringify({ types: [...document.querySelectorAll(".pics__types button")].map((b) => b.textContent), on: document.querySelector(".pics__types [aria-pressed=true]").textContent, shown: document.querySelectorAll(".pics__grid li").length, viewer: document.querySelector(".viewer").open && document.querySelector(".viewer__bar").innerText.replace(/\\n+/g, " | "), focus: document.activeElement.getAttribute("aria-label"), overflow: document.documentElement.scrollWidth - innerWidth })`);
  console.log(await pics());
  await evalJs(`document.querySelectorAll(".pics__types button")[1].click()`);
  await sleep(500);
  console.log("first type", await pics());
  await evalJs(`(() => { const b = document.querySelector(".pics__grid button"); b.focus(); b.click() })()`);
  await sleep(900);
  await shot(`${prefix}media-7`);
  console.log("opened", await pics());
  await key("ArrowRight");
  await sleep(400);
  console.log("next", await pics());
  await key("Escape");
  await sleep(400);
  console.log("closed", await pics());
  await evalJs(`document.querySelector(".pics > .btn")?.click()`);
  await evalJs(`(() => { document.querySelector(".pics__grid button").click(); setTimeout(() => document.querySelector(".viewer a").click(), 300) })()`);
  await sleep(2800);
  console.log("followed the project link", await evalJs(`location.pathname + " scrollable: " + (getComputedStyle(document.documentElement).overflowY !== "hidden")`));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  await to(".doors");
  await sleep(600);
  await shot(`${prefix}media-still`);
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--build")) {
  // home: tender to handover. Middle and end of each stage, then a jump to the end, then reduced motion
  const state = () => evalJs(`JSON.stringify({ pinned: document.querySelector(".build").classList.contains("is-pinned"), stages: [...document.querySelectorAll(".build__list li")].map((l) => l.style.getPropertyValue("--k")), stage: (({ top, bottom }) => [top, bottom].map(Math.round))(document.querySelector(".build__stage").getBoundingClientRect()), screen: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth })`);
  const span = JSON.parse(await evalJs(`(() => { const b = document.querySelector(".build"), s = b.querySelector(".build__stage"), l = b.querySelector(".build__list"), vh = innerHeight, y = (e) => e.getBoundingClientRect().top + scrollY; return JSON.stringify(b.classList.contains("is-pinned") ? [y(b) - vh * 0.6, y(b) - parseFloat(s.style.top) + (b.offsetHeight - s.offsetHeight) * 0.94] : [y(l) - vh * 0.85, y(l) + l.offsetHeight - vh * 0.85]) })()`));
  for (const [k, t] of [0.95, 1.95, 2.95, 3.5, 4.5, 5.3, 5.6, 6].entries()) {
    await evalJs(`window.scrollTo({ top: ${span[0]} + ${span[1] - span[0]} * ${t / 6}, behavior: "instant" })`);
    await sleep(1300);
    await shot(`${prefix}build-${k}`);
    console.log(t, await state());
  }
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(900);
  console.log("after a jump to the end", await state());
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  await evalJs(`window.scrollTo({ top: document.querySelector(".build").getBoundingClientRect().top + scrollY - 110, behavior: "instant" })`);
  await sleep(800);
  await shot(`${prefix}build-still`);
  console.log("reduced motion", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--menu")) {
  // desktop menu: every group by mouse, crossing the bar, leaving, keyboard, following a link
  const state = () => evalJs(`JSON.stringify({ open: document.querySelector(".nav__top[aria-expanded=true]")?.textContent ?? null, sheet: document.querySelector(".header__sheet").offsetHeight, needs: 64 + (document.querySelector(".nav__panel:not([hidden])")?.offsetHeight ?? 0), path: location.pathname, overflow: document.documentElement.scrollWidth - innerWidth })`);
  const move = (x, y) => send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  const tops = JSON.parse(await evalJs(`JSON.stringify([...document.querySelectorAll(".nav__top")].map((b) => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }))`));
  await move(400, 600);
  await evalJs(`window.scrollTo({ top: document.querySelector("#s-landmarks").getBoundingClientRect().top + scrollY - 120, behavior: "instant" })`);
  await sleep(1500);
  for (const [i, t] of tops.entries()) {
    await move(t.x, t.y);
    await sleep(900);
    console.log(i, await state());
    await shot(`${prefix}menu-${i}`);
  }
  await move(tops[2].x, tops[2].y);
  await sleep(700);
  for (const x of [tops[1].x, tops[0].x]) {
    await move(x, 60);
    await sleep(40);
  }
  await move(200, 220);
  await sleep(500);
  console.log("crossed two groups on the way in (still Projects)", await state());
  const box = JSON.parse(await evalJs(`(() => { const r = document.querySelector(".nav__panel:not([hidden]) .nav__col:nth-child(2) a").getBoundingClientRect(); return JSON.stringify({ x: r.left + 20, y: r.top + 10 }) })()`));
  await move(400, 800);
  await sleep(700);
  console.log("left it", await state());
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(1200);
  await move(tops[2].x, tops[2].y);
  await sleep(900);
  await shot(`${prefix}menu-5`);
  await move(box.x, box.y);
  await sleep(200);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
  await sleep(2500);
  console.log("followed a link", await state());
  const key = async (k, code, text) => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: code, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: code });
    await sleep(300);
  };
  await move(400, 800);
  await evalJs(`document.querySelector(".header__brand").focus()`);
  await key("Tab", 9);
  console.log("tabbed to the first group", await state());
  await key("Tab", 9);
  console.log("tabbed into it, on:", await evalJs("document.activeElement.textContent"));
  await key("Escape", 27);
  console.log("escape", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--slider")) {
  // home: hold-and-slide landmarks (drag, flick, neighbour, dot, key, open), then the two client lines
  const state = () => evalJs(`JSON.stringify({ front: document.querySelector(".is-front .slider__cap")?.textContent, dot: document.querySelector(".slider__dots [aria-current]")?.getAttribute("aria-label"), loaded: [...document.querySelectorAll(".slider img")].filter((i) => i.naturalWidth).length, path: location.pathname, overflow: document.documentElement.scrollWidth - innerWidth })`);
  const centre = (sel) => evalJs(`window.scrollTo({ top: document.querySelector("${sel}").getBoundingClientRect().top + scrollY - innerHeight * 0.2, behavior: "instant" })`);
  const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  await centre(".slider");
  await sleep(1500);
  await shot(`${prefix}slider-0`);
  console.log("at rest", await state());
  const at = JSON.parse(await evalJs(`(() => { const r = document.querySelector(".is-front .slider__pane").getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }) })()`));
  const drag = async (by, steps, wait, hold) => {
    await mouse("mousePressed", at.x, at.y);
    for (let i = 1; i <= steps; i++) {
      await mouse("mouseMoved", at.x + (by * i) / steps, at.y);
      await sleep(wait);
    }
    if (hold) await hold();
    await mouse("mouseReleased", at.x + by, at.y);
    await sleep(1200);
  };
  await drag(-at.w * 0.45, 12, 20, async () => {
    await sleep(200);
    await shot(`${prefix}slider-1`);
  });
  console.log("held just short of half way, let go (same one)", await state());
  await drag(-at.w * 0.6, 12, 20);
  console.log("dragged past half way (next)", await state());
  await shot(`${prefix}slider-2`);
  await drag(at.w * 0.25, 4, 8);
  console.log("short flick back (previous)", await state());
  const edge = at.x - at.w / 2 - 30;
  await mouse("mousePressed", edge, at.y);
  await mouse("mouseReleased", edge, at.y);
  await sleep(1200);
  console.log("clicked the left neighbour (loops to the last)", await state());
  await shot(`${prefix}slider-3`);
  await evalJs(`document.querySelectorAll(".slider__dots button")[3].click()`);
  await sleep(1200);
  console.log("fourth dot", await state());
  await evalJs(`document.querySelector(".slider__dots button").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))`);
  await sleep(1200);
  console.log("right arrow (fifth)", await state());
  await centre("#clients .marquee");
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 }); // hovering pauses the lines
  await sleep(1500);
  const lines = () => evalJs(`JSON.stringify([...document.querySelectorAll("#clients .marquee__track")].map((t) => Math.round(t.getBoundingClientRect().left)))`);
  const before = await lines();
  await sleep(1500);
  console.log("client lines", before, "then", await lines());
  await shot(`${prefix}slider-4`);
  await centre(".slider");
  await sleep(600);
  await mouse("mousePressed", at.x, at.y);
  await mouse("mouseReleased", at.x, at.y);
  await sleep(2500);
  console.log("clicked the front one (opens it)", await evalJs("location.pathname"));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  await centre("#clients .marquee");
  await sleep(1000);
  await shot(`${prefix}slider-5`);
  console.log("reduced motion", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--trio")) {
  // home: three businesses on one line, along its scroll, then a jump to the end, then reduced motion
  const state = () => evalJs(`JSON.stringify({ pinned: document.querySelector(".trio").classList.contains("is-pinned"), reach: document.querySelector(".trio__body").style.getPropertyValue("--reach"), steps: [...document.querySelectorAll(".trio__step")].map((s) => s.style.getPropertyValue("--in")), stage: [document.querySelector(".trio__stage").getBoundingClientRect().top, document.querySelector(".trio__stage").getBoundingClientRect().bottom].map(Math.round), screen: innerHeight, overflow: document.documentElement.scrollWidth - innerWidth })`);
  let k = 0;
  for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    await evalJs(`(() => { const r = document.querySelector(".trio").getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - innerHeight * 0.5 + (r.height - innerHeight * 0.3) * ${f}, behavior: "instant" }) })()`);
    await sleep(1200);
    await shot(`${prefix}trio-${k++}`);
    console.log(f, await state());
  }
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(500);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(900);
  console.log("after a jump to the end", await state());
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  console.log("reduced motion", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--type")) {
  // home: the heading that types itself. Sampled as it types, then on a hard scroll past it, then reduced motion
  const state = () => evalJs(`(() => { const h = document.querySelector(".typed"); const off = h.querySelector(".typed__off")?.textContent.length ?? 0; return JSON.stringify({ typed: h.textContent.length - off, of: h.textContent.length, height: h.offsetHeight, next: Math.round(h.nextElementSibling.getBoundingClientRect().top - h.getBoundingClientRect().top), label: !!h.getAttribute("aria-label"), paragraph: getComputedStyle(h.nextElementSibling).opacity }) })()`);
  console.log("before", await state());
  await evalJs(`window.scrollTo({ top: ${hero} + innerHeight * 0.7, behavior: "instant" })`);
  const began = Date.now();
  for (let i = 0; i < 80 && JSON.parse(await state()).typed < 109; i++) await sleep(25);
  console.log("typed in about", Date.now() - began, "ms");
  for (let k = 0; k < 2; k++) {
    await sleep(350);
    console.log(k, await state());
    await shot(`${prefix}type-${k}`);
  }
  await sleep(1500);
  console.log("end", await state());
  await send("Page.navigate", { url });
  await sleep(3000);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(300);
  console.log("jumped past", await state());
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  console.log("reduced motion", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--over")) {
  // home: the page sliding over the pinned hero, from the end of the flight to fully covered
  let k = 0;
  for (const f of [0, 0.08, 0.3, 0.55, 0.85, 1.1]) {
    await evalJs(`window.scrollTo({ top: ${hero} + innerHeight * ${f}, behavior: "instant" })`);
    await sleep(k ? 1300 : 3500);
    await shot(`${prefix}over-${k++}`);
    console.log(f, await evalJs(`JSON.stringify({ edge: Math.round(document.querySelector(".over").getBoundingClientRect().top), stage: Math.round(document.querySelector(".hero__stage").getBoundingClientRect().top), dim: document.querySelector(".hero").style.getPropertyValue("--over"), header: document.querySelector(".header").dataset.tone, overflow: document.documentElement.scrollWidth - innerWidth })`));
  }
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--team")) {
  // Our team (on /company/): arrival by its menu link's hash, along its scroll, a jump to the end, reduced motion
  const state = () => evalJs(`JSON.stringify((() => {
    const head = document.querySelector(".header").getBoundingClientRect().bottom;
    const all = [...document.querySelectorAll(".team__card")].map((c) => ({ r: c.getBoundingClientRect(), s: c.parentElement.getBoundingClientRect() }));
    const seen = all.filter((c) => c.s.bottom > head + 1 && c.s.top < innerHeight - 1);
    return { group: (document.querySelector(".team__now") ?? document.querySelector(".team__lead")).innerText, onScreen: seen.length, cutOff: seen.filter((c) => c.r.top < head - 1.5 || c.r.bottom > innerHeight + 1.5).length, small: all.filter((c) => c.r.width < c.s.width - 1).length, height: document.querySelector(".team").offsetHeight };
  })())`);
  const go = (f) => evalJs(`(() => { const r = document.querySelector(".team").getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - 92 + (r.height - innerHeight + 92) * ${f}, behavior: "instant" }) })()`);
  let k = 0;
  for (const f of [0, 0.08, 0.16, 0.3, 0.45, 0.6, 0.8, 1]) {
    await go(f);
    await sleep(1000);
    await shot(`${prefix}team-${k++}`);
    console.log(f, await state());
  }
  // the section leaving: its title must leave with it, never cross into the next one
  for (const left of [0.7, 0.4, 0.12]) {
    await evalJs(`window.scrollTo({ top: document.querySelector(".team").getBoundingClientRect().bottom + scrollY - innerHeight * ${left}, behavior: "instant" })`);
    await sleep(900);
    await shot(`${prefix}team-${k++}`);
    console.log("leaving", left, await evalJs(`JSON.stringify({ sectionEnd: Math.round(document.querySelector(".team").getBoundingClientRect().bottom), titleEnd: Math.round(document.querySelector(".team__title").getBoundingClientRect().bottom), tagEnd: Math.round((document.querySelector(".team__now") ?? document.querySelector(".team__lead")).getBoundingClientRect().bottom) })`));
  }
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(500);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(500);
  console.log("after a jump to the end, sideways overflow:", await evalJs("document.documentElement.scrollWidth - innerWidth"));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  await go(0);
  await sleep(1200);
  console.log("reduced motion", await state());
  await shot(`${prefix}team-still`);
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--desk")) {
  // Director's desk message (on /company/): along its scroll, then a jump to the end, then reduced motion
  const state = () => evalJs(`JSON.stringify({ pinned: document.querySelector(".desk").classList.contains("is-pinned"), waiting: [...document.querySelectorAll(".desk__word")].filter((w) => w.style.transform).length, words: document.querySelectorAll(".desk__word").length, stage: [document.querySelector(".desk__stage").getBoundingClientRect().top, document.querySelector(".desk__stage").getBoundingClientRect().bottom].map(Math.round), screen: innerHeight })`);
  let k = 0;
  for (const f of [0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.92, 1]) {
    // images above can still load and move the section, so look up its place each time
    await evalJs(`(() => { const r = document.querySelector(".desk").getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - innerHeight * 0.6 + (r.height - innerHeight * 0.1) * ${f}, behavior: "instant" }) })()`);
    await sleep(1100);
    await shot(`${prefix}desk-${k++}`);
    console.log(f, await state());
  }
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(600);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(900);
  console.log("after a jump to the end", await state(), "sideways overflow:", await evalJs("document.documentElement.scrollWidth - innerWidth"));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  console.log("reduced motion", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--wall")) {
  // all / ongoing projects wall: on arrival, along the flight, whole, then scrolled on; then a jump to the end and back
  const at = await evalJs(`document.querySelector(".owall-scene").getBoundingClientRect().top + scrollY`);
  // the completed wall (rise) is not pinned: its flight ends as it reaches the header
  const rise = await evalJs(`!!document.querySelector(".owall-scene--rise")`);
  const run = rise ? 0 : await evalJs(`document.querySelector(".owall-run").offsetHeight`);
  const head = rise ? 92 : await evalJs(`parseFloat(getComputedStyle(document.querySelector(".owall-stage")).top)`);
  const state = () => evalJs(`JSON.stringify({ whole: document.querySelector(".owall-scene").classList.contains("is-whole"), flying: [...document.querySelectorAll(".owall__cell")].filter((c) => c.style.transform).length, stageTop: Math.round(document.querySelector(".owall-stage").getBoundingClientRect().top) })`);
  await shot(`${prefix}wall-0`);
  let k = 0;
  for (const y of rise ? [at - H * 0.85, at - H * 0.6, at - H * 0.4, at - H * 0.22, at - head, at - head + H * 0.5] : [at - H * 0.45, at - head + run * 0.05, at - head + run * 0.35, at - head + run * 0.62, at - head + run, at - head + run + H * 0.5]) {
    await evalJs(`window.scrollTo({ top: ${Math.round(y)}, behavior: "instant" })`);
    await sleep(1100);
    await shot(`${prefix}wall-${++k}`);
    console.log(k, await state());
  }
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(600);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(700);
  console.log("after a jump to the end", await state(), "sideways overflow:", await evalJs("document.documentElement.scrollWidth - innerWidth"));
  await shot(`${prefix}wall-7`);
  // keyboard: tabbing from the last control into the wall mid-flight must finish it
  await evalJs(`window.scrollTo({ top: ${Math.round(at - H * 0.45)}, behavior: "instant" })`);
  await sleep(900);
  await evalJs(`[...document.querySelectorAll("main button")].at(-1).focus({ preventScroll: true })`);
  for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await sleep(500);
  console.log("after Tab", await state(), await evalJs(`document.activeElement.className + " top " + Math.round(document.activeElement.getBoundingClientRect().top)`));
  // a short filtered list, then reduced motion: both plain walls
  await send("Page.navigate", { url: url + (url.includes("?") ? "&" : "?") + (rise ? "q=hospital" : "q=medical") });
  await sleep(2500);
  await evalJs(`document.querySelector(".owall-scene").scrollIntoView({ block: "center", behavior: "instant" })`);
  await sleep(900);
  await shot(`${prefix}wall-short`);
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url });
  await sleep(2500);
  console.log("reduced motion", await state(), "pinned:", await evalJs(`document.querySelector(".owall-scene").classList.contains("is-live")`));
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--filters")) {
  // from any page: menu link to Ongoing, then tabs and typing; the URL and the list must agree
  const st = () => evalJs(`JSON.stringify({ q: location.search, tab: document.querySelector('.tabs [aria-pressed="true"]')?.textContent, wall: document.querySelectorAll(".owall__cell").length, cards: document.querySelectorAll(".results--live .pcard").length, hidden: [...document.querySelectorAll(".results--live .pcard")].filter((c) => getComputedStyle(c).opacity < 1).length })`);
  const tab = async (n) => { await evalJs(`[...document.querySelectorAll(".tabs button")].find((b) => b.textContent === "${n}").click()`); await sleep(700); console.log(n, await st()); };
  await evalJs(`document.querySelector('a[href*="status=ongoing"]').click()`);
  await sleep(3500);
  console.log("menu", await st());
  await shot(`${prefix}filters-arrive`);
  await tab("All");
  await tab("Completed");
  await tab("Ongoing");
  await evalJs(`document.querySelector("#pq").focus()`);
  for (const c of "medical") await send("Input.dispatchKeyEvent", { type: "char", text: c });
  await sleep(1200);
  console.log("typed", await evalJs(`document.querySelector("#pq").value`), await st());
  await evalJs(`document.querySelector('a[href*="status=completed"]').click()`);
  await sleep(1500);
  console.log("menu, same page", await st());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--journey")) {
  // company timeline at five points of its scroll, then a jump past it and back
  const b = await evalJs(`(() => { const r = document.querySelector(".jt").getBoundingClientRect(); return { top: r.top + scrollY, h: r.height } })()`);
  let k = 0;
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    await evalJs(`window.scrollTo({ top: ${Math.round(b.top - H * 0.72 + b.h * 0.06 + b.h * f * 0.94)}, behavior: "instant" })`);
    await sleep(1100);
    await shot(`${prefix}journey-${++k}`);
  }
  await send("Page.reload");
  await sleep(4500);
  await evalJs(`window.scrollTo({ top: 1e6, behavior: "instant" })`);
  await sleep(250);
  console.log("not lit after a jump to the end:", await evalJs(`document.querySelectorAll(".jt__step:not(.is-lit)").length`), "sideways overflow:", await evalJs("document.documentElement.scrollWidth - innerWidth"));
  ws.close();
  proc.kill();
  process.exit(0);
}
if (process.argv.includes("--map")) {
  // the India map forming: five points of its scroll, then one hard jump to the end
  const m = await evalJs(`(() => { const e = document.querySelector('.explorer__map'); return { top: e.getBoundingClientRect().top + scrollY, h: e.offsetHeight, vh: innerHeight } })()`);
  const from = m.top - m.vh * 0.62;
  const to = m.top - Math.max(116, (m.vh - m.h) / 2);
  const look = () => evalJs(`JSON.stringify({ outline: document.querySelector('.explorer__outline').style.strokeDashoffset, states: document.querySelector('.explorer__states').style.strokeDashoffset, points: [...document.querySelectorAll('.explorer__pts li')].filter(l => l.style.transform === 'scale(1)' || l.style.transform === 'scale(1.000)').length + '/' + document.querySelectorAll('.explorer__pts li').length, over: document.documentElement.scrollWidth - innerWidth })`);
  for (const p of [0.25, 0.5, 0.7, 0.85, 1]) {
    await evalJs(`window.scrollTo({ top: ${Math.ceil(from + (to - from) * p)}, behavior: "instant" })`);
    await sleep(1500);
    console.log(p, await look());
    await shot(`${prefix}map-${p}`);
  }
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(900);
  await evalJs(`window.scrollTo({ top: ${Math.ceil(to) + 2}, behavior: "instant" })`);
  for (const ms of [120, 250, 600]) {
    await sleep(ms);
    console.log("after a hard jump", await look());
  }
  ws.close();
  proc.kill();
  process.exit(0);
}
if (navOnly) {
  // page transition: click a link, shoot the curtain rising, covered, lifting, settled
  const click = (sel) => evalJs(`document.querySelector(${JSON.stringify(sel)})?.click()`);
  const state = () => evalJs(`JSON.stringify({ path: location.pathname, hash: location.hash, y: Math.round(scrollY), cls: document.documentElement.className, curtain: document.querySelector('.curtain')?.dataset.state })`);
  await evalJs(`window.scrollTo({ top: 1800, behavior: "instant" })`);
  await sleep(600);
  await click('footer a[href="/company/"], a[href="/company/"]');
  for (const [ms, name] of [[150, "rising"], [350, "covered"], [400, "lifting"], [900, "settled"]]) {
    await sleep(ms);
    await shot(`${prefix}nav-${name}`);
    console.log(name, await state());
  }
  await evalJs("history.back()");
  await sleep(200);
  await shot(`${prefix}nav-back`);
  console.log("back", await state());
  await sleep(1200);
  // cross-page hash link
  await click('a[href="/company/#leadership"]');
  await sleep(2200);
  await shot(`${prefix}nav-hash`);
  console.log("hash", await state());
  // same-page hash link: smooth scroll, no curtain
  await evalJs(`window.scrollTo({ top: 0, behavior: "instant" })`);
  await sleep(300);
  await click('a[href="/company/#clients"]');
  await sleep(120);
  console.log("same-page", await state());
  await sleep(1500);
  console.log("same-page settled", await state());
  ws.close();
  proc.kill();
  process.exit(0);
}
if (cursorOnly) {
  // the cursor stroke: a fast sweep, then a fast scroll under a still cursor
  await evalJs(`window.scrollTo(0, ${Math.round(hero * 0.45)})`);
  await sleep(1500);
  for (let i = 0; i <= 10; i++) {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 420 + i * 70, y: 330 + Math.sin(i / 2) * 60 });
    await sleep(16);
  }
  await shot(`${prefix}cursor-sweep`);
  await sleep(1600);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 820, y: 330 });
  await sleep(400);
  for (let i = 0; i < 14; i++) {
    await evalJs(`window.scrollBy(0, 90)`);
    await sleep(16);
  }
  await shot(`${prefix}cursor-scroll`);
  await sleep(1800);
  await shot(`${prefix}cursor-settled`);
  ws.close();
  proc.kill();
  process.exit(0);
}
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
