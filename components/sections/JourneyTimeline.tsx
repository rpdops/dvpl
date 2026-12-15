"use client";

import { useEffect, useRef } from "react";
import type { TIMELINE } from "@/content/company";
import { isFast, trackScrollSpeed } from "@/lib/scrollSpeed";

/**
 * Our journey through time: one line down the middle that fills with brand
 * blue as the page scrolls. Milestones sit left and right of it in turn, the
 * photograph on the other side. When the line reaches a milestone its year
 * marker lights up, the text comes to full strength and the photograph opens
 * outwards from the line. The span between milestones is written on the line.
 *
 * A milestone stays lit once reached. On a hard scroll it lights with no
 * animation, and without script or under reduced motion everything is lit.
 */

const FRONT = 0.72; // the line's tip sits this far down the screen

export function JourneyTimeline({ items }: { items: typeof TIMELINE }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = list.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const untrack = trackScrollSpeed();
    root.classList.add("is-live");
    const waiting = new Set(root.querySelectorAll<HTMLElement>(".jt__step"));

    let raf = 0;
    const draw = () => {
      raf = 0;
      const box = root.getBoundingClientRect();
      const tip = window.innerHeight * FRONT;
      root.style.setProperty("--fill", Math.min(1, Math.max(0, (tip - box.top) / box.height)).toFixed(4));
      for (const step of waiting) {
        const r = step.getBoundingClientRect();
        if (r.top > tip) continue;
        if (isFast() || r.bottom < 0) step.classList.add("is-instant");
        step.classList.add("is-lit");
        waiting.delete(step);
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      untrack();
      root.classList.remove("is-live");
    };
  }, []);

  return (
    <ol ref={list} className="jt">
      {items.map((t, i) => {
        const next = items[i + 1];
        const gap = next ? Number(next.year.slice(-4)) - Number(t.year.slice(-4)) : 0;
        return (
          <li className="jt__step" key={t.title}>
            <span className="jt__year">{t.year}</span>
            <div className="jt__text">
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </div>
            {t.photo && (
              <div className="jt__img">
                <img src={t.photo.src} alt={t.photo.alt} loading="lazy" decoding="async" />
              </div>
            )}
            {gap > 0 && (
              <span className="jt__gap" aria-hidden>
                {gap} years
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
