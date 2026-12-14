"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Client logos as a column parallax: tiles in four columns (two on phones),
 * each column sliding down at its own speed as the section passes, so the
 * wall moves in depth.
 *
 * Adapted from Skiper UI "Oliver parallax" (skiper30, https://skiper-ui.com/v1/skiper30,
 * by @gurvinder-singh02; itself inspired by olivierlarose, mill3.studio and
 * siena.film). Free version: attribution to Skiper UI is required, see
 * README and /concept. Rebuilt without framer-motion and Lenis: Lenis would
 * take over page scrolling, which the hero, the city scroll and the page
 * transitions rely on. The same column offsets and speeds are kept; scroll
 * sets a target and a short rAF follow eases towards it, only while the
 * section is on screen. Under reduced motion it is a plain still grid.
 */

export type Logo = { src: string; name: string };

// per column: start offset (share of the wall's height) and travel (× viewport height)
const COLS = [
  { top: -0.45, speed: 2 },
  { top: -0.95, speed: 3.3 },
  { top: -0.45, speed: 1.25 },
  { top: -0.75, speed: 3 },
];

export function ClientParallax({ logos }: { logos: Logo[] }) {
  const wall = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(4);

  // two columns on phones, four elsewhere
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const set = () => setCount(mq.matches ? 2 : 4);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("cpx--static");
      return;
    }
    const cols = Array.from(el.querySelectorAll<HTMLElement>(".cpx__col"));
    const cur = cols.map(() => 0);
    let first = true;
    let raf = 0;
    let visible = false;

    const frame = () => {
      raf = 0;
      const vh = window.innerHeight;
      const r = el.getBoundingClientRect();
      // 0 when the wall's top meets the bottom of the screen, 1 when its bottom leaves the top
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      let moving = false;
      cols.forEach((c, i) => {
        const t = p * vh * COLS[i].speed;
        cur[i] = first ? t : cur[i] + (t - cur[i]) * 0.12;
        if (Math.abs(t - cur[i]) > 0.3) moving = true;
        c.style.transform = `translate3d(0, ${cur[i].toFixed(1)}px, 0)`;
      });
      first = false;
      if (visible && moving) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(el);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [count]);

  const per = Math.ceil(logos.length / count);
  const columns = Array.from({ length: count }, (_, i) => logos.slice(i * per, i * per + per));

  return (
    <div ref={wall} className="cpx">
      {columns.map((col, i) => (
        <div key={`${count}-${i}`} className="cpx__col" style={{ top: `${COLS[i].top * 100}%` }}>
          {col.map((l) => (
            <figure key={l.name} className="cpx__tile">
              <img src={l.src} alt={l.name} loading="lazy" width={148} height={148} />
              <figcaption>{l.name}</figcaption>
            </figure>
          ))}
        </div>
      ))}
    </div>
  );
}
