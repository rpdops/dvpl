"use client";

import { useLayoutEffect, useRef } from "react";
import type { Project } from "@/content/types";
import { clamp01, pageTop, scrubWall } from "@/lib/scrubWall";
import { lastTileFill, WallTile } from "./WallTile";

/**
 * Projects (the All and Ongoing tabs) as one full-width wall of photographs on a dark stage that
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

export function FlightWall({ projects, showStatus }: { projects: Project[]; showStatus?: boolean }) {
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

    const draw = (p: number) => {
      box.classList.toggle("is-whole", p === 1);
      for (const t of tiles) {
        const k = clamp01((p - t.from) / (t.to - t.from));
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
        t.el.style.opacity = (0.3 + 0.7 * clamp01(k * 1.5)).toFixed(3);
        t.el.style.setProperty("--name", clamp01((k - 0.8) / 0.18).toFixed(3));
      }
    };

    const stop = scrubWall({
      root,
      draw,
      measure: () => {
        const top = parseFloat(getComputedStyle(stage).top) || 0; // where the stage pins
        const y = pageTop(box);
        return { start: y - window.innerHeight * 0.92, end: y - top + run.offsetHeight * 0.94 };
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live", "is-whole");
      for (const t of tiles) for (const k of ["transform", "opacity", "--name"]) t.el.style.removeProperty(k);
    };
  }, [projects, flies]);

  return (
    <div ref={scene} className="owall-scene" data-tone="dark">
      <div className="owall-stage" style={{ "--persp": `${PERSPECTIVE}px` } as React.CSSProperties}>
        <ul ref={wall} className={`owall${projects.length > 4 ? " owall--lead" : ""}`}>
          {projects.map((p, i) => (
            <WallTile key={p.slug} project={p} showStatus={showStatus} style={flies && i === projects.length - 1 ? lastTileFill(projects.length, true) : undefined} />
          ))}
        </ul>
      </div>
      <div className="owall-run" />
    </div>
  );
}
