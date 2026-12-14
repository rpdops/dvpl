"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef } from "react";

/**
 * Window grid: square photographs in a three-across collage that open like
 * windows as they come into view. Each starts as a small window pinned to the
 * bottom corner facing the middle of its row and opens up and across into its
 * full frame, revealing more of the picture rather than scaling it.
 *
 * Ported from a GSAP/Tailwind component to this codebase's plain CSS and one
 * small rAF tween, so it adds no dependency. Same motion: the frame (which
 * clips) scales up from its corner while the picture inside is counter-scaled
 * by the same amount, so the picture holds still and only settles from 112%
 * to 100%. It plays whenever a picture comes properly into view, scrolling
 * down or up, and shuts again once the picture is fully off screen.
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

/** Where an item sits: column, width within it, top or bottom of its row, how far it drops (vw), and its opening corner. */
type Place = { col: number; width: number; align: "start" | "end"; drop: number; corner: "left" | "right" };

// Three across on fixed columns (wide, middle, wide), two kinds of row in turn.
// A: large, a smaller one on the row's foot, large. B: small at the left, one
// dropped well down, a large one dropped a little. Every window opens from the
// bottom corner that faces the middle of its row.
const THREE: Place[] = [
  { col: 1, width: 100, align: "start", drop: 0, corner: "right" },
  { col: 2, width: 100, align: "end", drop: 0, corner: "left" },
  { col: 3, width: 100, align: "start", drop: 0, corner: "left" },
  { col: 1, width: 72.4, align: "start", drop: 0, corner: "left" },
  { col: 2, width: 100, align: "start", drop: 18.8, corner: "right" },
  { col: 3, width: 100, align: "start", drop: 4.5, corner: "left" },
];
// Two across, staggered.
const TWO: Place[] = [
  { col: 1, width: 100, align: "start", drop: 0, corner: "right" },
  { col: 2, width: 100, align: "start", drop: 12, corner: "left" },
];
// One down the middle, large and small in turn.
const ONE: Place[] = [
  { col: 1, width: 100, align: "start", drop: 0, corner: "right" },
  { col: 1, width: 78, align: "start", drop: 0, corner: "left" },
];

const power3Out = (t: number) => 1 - Math.pow(1 - t, 3);

export function WindowGrid({ items, start = 0.26, duration = 1.4, className = "" }: Props) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const three = window.matchMedia("(min-width: 1024px)");
    const two = window.matchMedia("(min-width: 640px)");
    if (!motion.matches) return;

    type W = { el: HTMLElement; pane: HTMLElement; pic: HTMLElement; p: number; t0: number; playing: boolean };
    const wins: W[] = Array.from(root.querySelectorAll<HTMLElement>("[data-window]")).map((el) => {
      const pane = el.firstElementChild as HTMLElement;
      return { el, pane, pic: pane.firstElementChild as HTMLElement, p: 0, t0: 0, playing: false };
    });

    const draw = (w: W) => {
      const k = power3Out(w.p);
      const frame = start + (1 - start) * k;
      const inner = (1.12 - 0.12 * k) / frame;
      w.pane.style.transform = `scale(${frame})`;
      w.pic.style.transform = `scale(${inner})`;
    };
    const setCorners = () => {
      const key = three.matches ? "three" : two.matches ? "two" : "one";
      for (const w of wins) {
        const origin = w.el.dataset[key] === "right" ? "100% 100%" : "0% 100%";
        w.pane.style.transformOrigin = origin;
        w.pic.style.transformOrigin = origin;
      }
    };
    setCorners();
    wins.forEach(draw);

    let raf = 0;
    const tick = (now: number) => {
      raf = 0;
      let busy = false;
      for (const w of wins) {
        if (!w.playing) continue;
        w.p = Math.min(1, (now - w.t0) / (duration * 1000));
        draw(w);
        if (w.p >= 1) w.playing = false;
        else busy = true;
      }
      if (busy) raf = requestAnimationFrame(tick);
    };
    const play = (w: W) => {
      w.p = 0;
      w.t0 = performance.now();
      w.playing = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const reset = (w: W) => {
      w.playing = false;
      w.p = 0;
      draw(w);
    };
    const byEl = new Map(wins.map((w) => [w.el as Element, w]));

    // Opens once the picture is properly on screen: its top 15% up from the
    // bottom on the way down, or its bottom 15% down from the top on the way up.
    const opener = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const w = byEl.get(e.target);
          if (w && e.isIntersecting && w.p === 0 && !w.playing) play(w);
        }
      },
      { rootMargin: "-15% 0px -15% 0px", threshold: 0 },
    );
    // Shuts only once the picture is fully off screen, ready to open next time.
    const shutter = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const w = byEl.get(e.target);
        if (w && !e.isIntersecting) reset(w);
      }
    });
    for (const w of wins) {
      opener.observe(w.el);
      shutter.observe(w.el);
    }
    three.addEventListener("change", setCorners);
    two.addEventListener("change", setCorners);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      opener.disconnect();
      shutter.disconnect();
      three.removeEventListener("change", setCorners);
      two.removeEventListener("change", setCorners);
      for (const w of wins) {
        w.pane.style.transform = w.pic.style.transform = "";
      }
    };
  }, [items, start, duration]);

  return (
    <ul ref={list} className={`wgrid ${className}`}>
      {items.map((it, i) => {
        const t = THREE[i % THREE.length];
        const w = TWO[i % TWO.length];
        const o = ONE[i % ONE.length];
        const vars = {
          "--c1": `${o.col}`,
          "--r1": `${i + 1}`,
          "--w1": `${o.width}%`,
          "--s1": o.align,
          "--d1": `${o.drop}vw`,
          "--j1": i % 2 ? "end" : "start",
          "--c2": `${w.col}`,
          "--r2": `${Math.floor(i / 2) + 1}`,
          "--w2": `${w.width}%`,
          "--s2": w.align,
          "--d2": `${w.drop}vw`,
          "--c3": `${t.col}`,
          "--r3": `${Math.floor(i / 3) + 1}`,
          "--w3": `${t.width}%`,
          "--s3": t.align,
          "--d3": `${t.drop}vw`,
        } as CSSProperties;
        const body = (
          <>
            <div data-window data-one={o.corner} data-two={w.corner} data-three={t.corner} className="wgrid__win">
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
          <li key={it.src + i} style={vars} className="wgrid__item">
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
