"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { isFast, trackScrollSpeed } from "@/lib/scrollSpeed";

/**
 * Window grid: photographs in even rows (three across on a desktop, two on a
 * tablet, one on a phone) that open like windows as they come into view. Each
 * starts as a small window in its bottom-left corner and opens up and across
 * into its full frame, revealing more of the picture rather than scaling it.
 *
 * Ported from a GSAP/Tailwind component to plain CSS and one small rAF tween.
 * The frame (which clips) scales up from its corner while the picture inside
 * is counter-scaled by the same amount, so the picture holds still and only
 * settles from 112% to 100%.
 *
 * Built for people reading, not watching: a window starts opening just
 * before it reaches the screen, opens once and stays open, and on a hard
 * scroll (or one that skips past it) it is simply open.
 */

export type WindowItem = {
  src: string;
  alt: string;
  title: string;
  /** second half of the caption, muted: a city, a credit */
  note?: string;
  href?: string;
};

type Props = {
  items: WindowItem[];
  /** how big each window starts, as a share of its frame, 0 to 1 */
  start?: number;
  /** seconds a window takes to open */
  duration?: number;
  className?: string;
};

const power3Out = (t: number) => 1 - Math.pow(1 - t, 3);

export function WindowGrid({ items, start = 0.4, duration = 0.9, className = "" }: Props) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = list.current;
    if (!root) return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const untrack = trackScrollSpeed();

    type W = { el: HTMLElement; pane: HTMLElement; pic: HTMLElement; p: number; t0: number; state: "shut" | "opening" | "open" };
    const wins: W[] = Array.from(root.querySelectorAll<HTMLElement>("[data-window]")).map((el) => {
      const pane = el.firstElementChild as HTMLElement;
      return { el, pane, pic: pane.firstElementChild as HTMLElement, p: 0, t0: 0, state: "shut" };
    });

    const draw = (w: W) => {
      const k = power3Out(w.p);
      const frame = start + (1 - start) * k;
      const inner = (1.12 - 0.12 * k) / frame;
      w.pane.style.transform = `scale(${frame})`;
      w.pic.style.transform = `scale(${inner})`;
    };

    let raf = 0;
    const tick = (now: number) => {
      raf = 0;
      let busy = false;
      for (const w of wins) {
        if (w.state !== "opening") continue;
        w.p = Math.min(1, (now - w.t0) / (duration * 1000));
        draw(w);
        if (w.p >= 1) w.state = "open";
        else busy = true;
      }
      if (busy) raf = requestAnimationFrame(tick);
    };
    const open = (w: W, instant: boolean) => {
      if (w.state !== "shut") return;
      if (instant) {
        w.p = 1;
        w.state = "open";
        draw(w);
        return;
      }
      w.state = "opening";
      w.t0 = performance.now();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // Windows already on screen or above it when the page loads are open.
    const vh = window.innerHeight;
    for (const w of wins) {
      if (w.el.getBoundingClientRect().top < vh * 0.9) {
        w.p = 1;
        w.state = "open";
      }
      draw(w);
    }

    const byEl = new Map(wins.map((w) => [w.el as Element, w]));
    // starts opening as its top comes within 10% of the screen's bottom edge
    const opener = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const w = byEl.get(e.target);
          if (w && e.isIntersecting) open(w, isFast());
        }
      },
      { rootMargin: "0px 0px 10% 0px", threshold: 0 },
    );
    wins.forEach((w) => w.state === "shut" && opener.observe(w.el));

    // a fling can carry a window past the screen between two checks: open it
    const sweep = () => {
      for (const w of wins) if (w.state === "shut" && w.el.getBoundingClientRect().bottom < 0) open(w, true);
    };
    window.addEventListener("scroll", sweep, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      opener.disconnect();
      window.removeEventListener("scroll", sweep);
      untrack();
      for (const w of wins) w.pane.style.transform = w.pic.style.transform = "";
    };
  }, [items, start, duration]);

  return (
    <ul ref={list} className={`wgrid ${className}`}>
      {items.map((it, i) => {
        const body = (
          <>
            <div data-window className="wgrid__win">
              <div className="wgrid__pane">
                <div className="wgrid__pic">
                  <img src={it.src} alt={it.alt} loading="lazy" decoding="async" />
                </div>
              </div>
            </div>
            <p className="wgrid__cap">
              {it.title}
              {it.note && <span> · {it.note}</span>}
            </p>
          </>
        );
        return (
          <li key={it.src + i} className="wgrid__item">
            {it.href ? (
              <Link href={it.href} className="wgrid__link">
                {body}
              </Link>
            ) : (
              <div className="wgrid__link">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default WindowGrid;
