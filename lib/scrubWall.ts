/**
 * Ties a scene to scroll position. Calls draw(p) with p from 0 (scene
 * entering the screen) to 1 (everything in place), lightly smoothed, both ways.
 * Because p only depends on where the page is, a hard scroll cannot skip it.
 * Used by FlightWall, CompletedWall, DeskMessage, BusinessSteps, BuildStages and PresenceExplorer. Returns a clean-up function.
 */
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Distance from the top of the page, ignoring transforms such as the page's entrance slide. */
export const pageTop = (el: HTMLElement) => {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
};

/**
 * Can this block be pinned whole, centred under the header? Sets its sticky
 * `top` and answers on each measure. The answer is kept per layout: a phone's
 * address bar coming and going changes the height a little, and that must not
 * switch pinning on or off mid-read.
 */
export function pinFit(held: HTMLElement) {
  let pinned = false;
  let was = { w: 0, h: 0, vh: 0 };
  return () => {
    const vh = window.innerHeight;
    const w = document.documentElement.clientWidth;
    const h = held.offsetHeight;
    const head = document.querySelector<HTMLElement>(".header")?.getBoundingClientRect().bottom || 92;
    if (was.w !== w || was.h !== h || Math.abs(was.vh - vh) > 160) {
      pinned = vh - head - h >= 24;
      was = { w, h, vh };
    }
    const top = Math.round(head + Math.max(0, vh - head - h) / 2);
    held.style.top = pinned ? `${top}px` : "";
    return { pinned, top, vh };
  };
}

export function scrubWall(opts: {
  /** element whose links, when reached by keyboard, finish the scene */
  root: HTMLElement;
  /** scroll positions where the motion starts and ends */
  measure: () => { start: number; end: number };
  draw: (p: number) => void;
}) {
  const { root, measure, draw } = opts;
  let start = 0;
  let end = 1;
  let raf = 0;
  let last = 0;
  let p = 0;

  const mark = () => {
    const m = measure();
    // never ask for more scroll than the page has
    end = Math.min(m.end, document.documentElement.scrollHeight - window.innerHeight);
    start = m.start;
  };
  const target = () => (end <= start ? 1 : clamp01((window.scrollY - start) / (end - start)));
  const frame = (now: number) => {
    raf = 0;
    const goal = target();
    p += (goal - p) * (1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 13));
    last = now;
    if (Math.abs(goal - p) < 0.0008) p = goal;
    draw(p);
    if (p !== goal) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (raf) return;
    last = performance.now() - 16;
    raf = requestAnimationFrame(frame);
  };
  const onResize = () => {
    mark();
    kick();
  };
  const onFocus = (e: FocusEvent) => {
    if (p === 1 || !(e.target as HTMLElement).matches(":focus-visible")) return;
    window.scrollTo({ top: Math.ceil(end) + 1, behavior: "instant" });
    p = 1;
    draw(1);
  };

  mark();
  p = target();
  draw(p);
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", onResize);
  root.addEventListener("focusin", onFocus);
  // the page above can change height (fonts, wrapping): keep the marks true
  const sizes = new ResizeObserver(onResize);
  sizes.observe(document.body);
  return () => {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener("scroll", kick);
    window.removeEventListener("resize", onResize);
    root.removeEventListener("focusin", onFocus);
    sizes.disconnect();
  };
}
