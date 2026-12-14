"use client";

import { useEffect, useRef } from "react";
import { INDIA_OUTLINE, MAP } from "@/content/indiaMap";

export type City = { name: string; state: string; x: number; y: number };

/**
 * Where DVPL builds: a pinned run of every project city in large type. As
 * you scroll, a window of light travels through the list: two or three
 * names are white, the rest sit in dark grey; the block glides up line by
 * line to keep the lit names in place, and each lit city's dot glows on the
 * small India map. Near the end the statement comes in under the list.
 *
 * Scroll drives a target; a short follow (rAF, only while on screen) eases
 * towards it, so it stays fluid on fast scrolls. Under reduced motion it is
 * a plain static list.
 */
export function CityScroll({ cities, statement }: { cities: City[]; statement: string }) {
  const section = useRef<HTMLElement>(null);
  const block = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const sec = section.current;
    const blk = block.current;
    if (!sec || !blk) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sec.classList.add("cities--static");
      return;
    }
    const words = Array.from(blk.querySelectorAll<HTMLElement>(".cities__w"));
    const dots = Array.from(sec.querySelectorAll<SVGCircleElement>(".cities__dot"));
    const N = words.length;
    const W = 2.2; // how many names the light spans either side

    let mids: number[] = [];
    let stageH = window.innerHeight;
    const measure = () => {
      mids = words.map((w) => w.offsetTop + w.offsetHeight / 2);
      stageH = sec.querySelector<HTMLElement>(".cities__stage")?.clientHeight ?? window.innerHeight;
    };

    const cur = { c: -0.6, y: 0, s: 0 };
    let first = true;
    const target = () => {
      const r = sec.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 1;
      const q = Math.min(1, p / 0.8);
      const c = -0.6 + q * (N - 1 + 1.2);
      const i0 = Math.min(N - 1, Math.max(0, Math.floor(c)));
      const i1 = Math.min(N - 1, i0 + 1);
      const f = Math.min(1, Math.max(0, c - Math.floor(c)));
      const mid = c < 0 ? mids[0] : mids[i0] + (mids[i1] - mids[i0]) * f;
      return { c, y: stageH * 0.34 - mid, s: Math.min(1, Math.max(0, (p - 0.72) / 0.18)) };
    };

    let raf = 0;
    let visible = false;
    const frame = () => {
      raf = 0;
      const t = target();
      if (first) {
        Object.assign(cur, t);
        first = false;
      }
      cur.c += (t.c - cur.c) * 0.18;
      cur.y += (t.y - cur.y) * 0.18;
      cur.s += (t.s - cur.s) * 0.18;
      blk.style.transform = `translate3d(0, ${cur.y.toFixed(1)}px, 0)`;
      for (let i = 0; i < N; i++) {
        let l = Math.max(0, 1 - Math.abs(i - cur.c) / W);
        l = l * l * (3 - 2 * l);
        words[i].style.setProperty("--l", l.toFixed(3));
        dots[i]?.style.setProperty("--l", l.toFixed(3));
      }
      sec.style.setProperty("--s", cur.s.toFixed(3));
      const settled = Math.abs(t.c - cur.c) + Math.abs(t.y - cur.y) + Math.abs(t.s - cur.s) < 0.002;
      if (visible && !settled) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(sec);
    const onResize = () => {
      measure();
      kick();
    };
    measure();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [cities]);

  return (
    <section ref={section} id="where" className="cities dark" data-tone="dark" aria-labelledby="c-where">
      <div className="cities__stage">
        <h2 id="c-where" className="sr-only">
          Where DVPL builds
        </h2>
        <p className="cities__label">Where DVPL builds</p>
        <div className="cities__window">
          <p ref={block} className="cities__list">
            {cities.map((c, i) => (
              <span key={c.name} className="cities__w" title={c.state}>
                {c.name}
                {i < cities.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>
        </div>
        <div className="cities__foot">
          <p className="cities__statement">{statement}</p>
          <figure className="cities__map" aria-hidden="true">
            <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`}>
              <path d={INDIA_OUTLINE} className="cities__outline" />
              {cities.map((c) => (
                <circle key={c.name} className="cities__dot" cx={c.x} cy={c.y} r={13} />
              ))}
            </svg>
            <figcaption>{cities.length} project locations</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
