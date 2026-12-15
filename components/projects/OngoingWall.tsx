"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { SECTOR_LABEL } from "@/content/projects";
import type { Project } from "@/content/types";

/**
 * Ongoing projects as one full-width wall of photographs on a dark stage that
 * assembles in 3D as the page scrolls. All tiles start as a dim cluster far
 * behind the screen, tipped past edge-on (so upside down). They tumble
 * forward through one shared perspective, each on its own timing, overlapping
 * on the way, and lock into an even grid. Scrolling back takes it apart again.
 *
 * The stage is pinned while the wall assembles. It may be taller than the
 * screen: sticky holds it by its top edge, and once assembled the rest
 * scrolls by like any page.
 *
 * Written for this site after watching the public demo of Skiper UI's "Scroll
 * images reveal 001" (skiper32, a paid component): same idea, none of its
 * code, and no framer-motion, GSAP or Lenis.
 *
 * Everything follows scroll position, so a hard scroll cannot skip it. Short,
 * filtered lists and reduced motion get the finished wall, with no pinning.
 */

const PERSPECTIVE = 1000;

/** Steady per-tile random number, 0 to 1. */
const seeded = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function OngoingWall({ projects }: { projects: Project[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLUListElement>(null);
  const flies = projects.length > 8;

  useLayoutEffect(() => {
    const box = scene.current;
    const root = wall.current;
    if (!flies || !box || !root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    box.classList.add("is-live");
    const stage = root.parentElement as HTMLElement;
    const run = box.lastElementChild as HTMLElement;

    const tiles = Array.from(root.children as HTMLCollectionOf<HTMLElement>).map((el, i) => {
      const from = seeded(i, 1) * 0.34;
      return {
        el,
        from,
        to: Math.min(1, from + 0.56 + seeded(i, 2) * 0.14),
        tip: 100 + seeded(i, 3) * 62, // degrees; past 90 it starts upside down
        depth: 2500 + seeded(i, 4) * 1100,
        drift: (seeded(i, 5) - 0.5) * 420,
        t: -1,
      };
    });

    let top = 0; // where the stage pins, below the header
    let start = 0; // scroll position where the flight begins
    let end = 1; // and where the wall is whole
    const measure = () => {
      top = parseFloat(getComputedStyle(stage).top) || 0;
      const y = box.getBoundingClientRect().top + window.scrollY;
      start = y - window.innerHeight * 0.92;
      end = y - top + run.offsetHeight * 0.94;
    };
    const target = () => clamp((window.scrollY - start) / (end - start));

    const draw = (p: number) => {
      box.classList.toggle("is-whole", p === 1);
      for (const t of tiles) {
        const k = clamp((p - t.from) / (t.to - t.from));
        if (k === t.t) continue;
        t.t = k;
        if (k === 1) {
          t.el.style.transform = "";
          t.el.style.opacity = "";
          t.el.style.setProperty("--name", "1");
          continue;
        }
        const back = Math.pow(1 - k, 1.9); // eased so the last stretch is not a lunge
        const tip = t.tip * Math.pow(1 - k, 1.25);
        t.el.style.transform = `translate3d(0, ${(t.drift * back).toFixed(1)}px, ${(-t.depth * back).toFixed(1)}px) rotateX(${(-tip).toFixed(2)}deg)`;
        t.el.style.opacity = (0.3 + 0.7 * clamp(k * 1.5)).toFixed(3);
        t.el.style.setProperty("--name", clamp((k - 0.8) / 0.18).toFixed(3));
      }
    };

    let raf = 0;
    let last = 0;
    let p = 0;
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
      measure();
      kick();
    };
    // reaching a tile with the keyboard finishes the wall, so it is readable
    const onFocus = (e: FocusEvent) => {
      if (p === 1 || !(e.target as HTMLElement).matches(":focus-visible")) return;
      window.scrollTo({ top: Math.ceil(end) + 1, behavior: "instant" });
      p = 1;
      draw(1);
    };

    measure();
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
      box.classList.remove("is-live", "is-whole");
      for (const t of tiles) t.el.removeAttribute("style");
    };
  }, [projects, flies]);

  return (
    <div ref={scene} className="owall-scene" data-tone="dark">
      <div className="owall-stage" style={{ "--persp": `${PERSPECTIVE}px` } as React.CSSProperties}>
        <ul ref={wall} className={`owall${projects.length > 4 ? " owall--lead" : ""}`}>
          {projects.map((p) => (
            <li key={p.slug} className="owall__cell">
              <Link href={`/projects/${p.slug}/`} className="owall__tile">
                {p.cover && <img src={p.cover.src} alt={p.cover.alt} decoding="async" />}
                <span className="owall__text">
                  <strong>{p.shortName ?? p.name}</strong>
                  <span>
                    {p.city}, {p.stateCode} · {SECTOR_LABEL[p.sector]}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="owall-run" />
    </div>
  );
}
