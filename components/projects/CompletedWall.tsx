"use client";

import { useLayoutEffect, useRef } from "react";
import type { Project } from "@/content/types";
import { clamp01, pageTop, scrubWall } from "@/lib/scrubWall";
import { lastTileFill, WallTile } from "./WallTile";

/**
 * Completed projects as a wall whose columns start as a staircase, the centre
 * one highest and the outer ones lowest, all dimmed. As the page scrolls the
 * outer columns catch up, everything brightens, and the rows line up as
 * the wall reaches the header. The page is never held in place.
 *
 * Written for this site from the owner's screenshots of a Skiper UI demo
 * ("scroll effect with GSAP", a paid component): same idea, none of its code,
 * and no GSAP.
 *
 * Short, filtered lists and reduced motion get the finished wall.
 */
export function CompletedWall({ projects }: { projects: Project[] }) {
  const scene = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLUListElement>(null);
  const rises = projects.length > 8;

  useLayoutEffect(() => {
    const box = scene.current;
    const root = wall.current;
    if (!rises || !box || !root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    box.classList.add("is-live");
    const tiles = Array.from(root.children as HTMLCollectionOf<HTMLElement>);
    let cols = 1;
    let vh = 1;

    const stop = scrubWall({
      root,
      measure: () => {
        cols = getComputedStyle(root).gridTemplateColumns.split(" ").length;
        vh = window.innerHeight;
        const head = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 92;
        const y = pageTop(box);
        return { start: y - vh, end: y - head };
      },
      draw: (p) => {
        box.classList.toggle("is-whole", p === 1);
        tiles.forEach((el, i) => {
          if (p === 1) {
            el.style.transform = "";
            el.style.opacity = "";
            return;
          }
          const col = i % cols;
          // 0 for the centre column, 1 for the outermost; with two columns the right one trails
          const far = cols === 2 ? col : Math.abs(col - (cols - 1) / 2) / ((cols - 1) / 2);
          const drop = vh * (0.05 + (cols === 2 ? 0.45 : 0.75) * Math.pow(far, 1.25)) * (1 - p);
          el.style.transform = `translate3d(0, ${drop.toFixed(1)}px, 0)`;
          el.style.opacity = (0.5 + 0.5 * clamp01(p * 1.45 - far * 0.35)).toFixed(3);
        });
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live", "is-whole");
      for (const el of tiles) for (const k of ["transform", "opacity"]) el.style.removeProperty(k);
    };
  }, [projects, rises]);

  return (
    <div ref={scene} className="owall-scene owall-scene--rise" data-tone="dark">
      <div className="owall-stage">
        <ul ref={wall} className="owall">
          {projects.map((p, i) => (
            <WallTile key={p.slug} project={p} style={rises && i === projects.length - 1 ? lastTileFill(projects.length, false) : undefined} />
          ))}
        </ul>
      </div>
    </div>
  );
}
