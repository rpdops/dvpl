/**
 * How fast the page is scrolling right now, shared by every scroll effect.
 * On a hard fling an entrance animation would play for content the visitor is
 * already past, so effects ask isFast() and show their content at once
 * instead of animating it.
 */

let speed = 0; // px per ms, smoothed
let lastY = 0;
let lastT = 0;
let users = 0;

const onScroll = () => {
  const t = performance.now();
  const y = window.scrollY;
  const dt = t - lastT;
  if (dt > 0 && dt < 200) speed = speed * 0.5 + (Math.abs(y - lastY) / dt) * 0.5;
  else speed = 0;
  lastY = y;
  lastT = t;
};

/** Start tracking; returns a function that stops it. */
export function trackScrollSpeed() {
  if (users++ === 0) {
    lastY = window.scrollY;
    lastT = performance.now();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  return () => {
    if (--users === 0) window.removeEventListener("scroll", onScroll);
  };
}

/** True while the page moves faster than about two screens a second. */
export function isFast() {
  return performance.now() - lastT < 120 && speed > (window.innerHeight * 2) / 1000;
}
