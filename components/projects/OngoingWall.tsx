"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { SECTOR_LABEL } from "@/content/projects";
import type { Project } from "@/content/types";

/**
 * Ongoing projects as one wall of photographs. Each tile starts tipped back
 * and small, deep behind the page, and flies up into its place as it scrolls
 * in, every tile on its own path and timing, until they lock into the wall.
 *
 * Written for this site after watching the public demo of Skiper UI's "Scroll
 * images reveal 001" (skiper32, a paid component): same idea, none of its
 * code, and no framer-motion, GSAP or Lenis.
 *
 * Tiles already on screen on arrival fly in by themselves, so the visitor
 * never lands on an empty space. The rest follow scroll position, so a hard scroll cannot skip it: a tile
 * well inside the screen is always in place. A tile that has landed stays.
 * Under reduced motion the wall is simply there.
 */

const ENTER = 1.04; // tile top, in screen heights, where its flight starts
const LAND = 0.54; // and where it has landed

/** Steady per-tile random number, 0 to 1. */
const seeded = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function OngoingWall({ projects }: { projects: Project[] }) {
  const wall = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const root = wall.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tiles = Array.from(root.children as HTMLCollectionOf<HTMLElement>).map((cell, i) => ({
      cell,
      el: cell.firstElementChild as HTMLElement,
      delay: seeded(i, 1) * 0.1,
      tip: 48 + seeded(i, 2) * 26, // degrees back
      turn: (seeded(i, 3) - 0.5) * 36,
      depth: 380 + seeded(i, 4) * 620, // px behind the page
      drop: 60 + seeded(i, 5) * 160,
      pull: 0.25 + seeded(i, 6) * 0.35, // how far it starts towards the middle
      p: 0,
      landed: false,
      auto: false, // on screen on arrival: flies in without waiting for scroll
    }));
    type Tile = (typeof tiles)[number];

    const land = (t: Tile) => {
      t.p = 1;
      t.landed = true;
      t.el.style.transform = t.el.style.opacity = t.el.style.willChange = "";
    };
    const draw = (t: Tile, toMiddle: number) => {
      const k = Math.pow(1 - t.p, 1.5);
      t.el.style.willChange = "transform, opacity";
      t.el.style.opacity = String(Math.min(1, t.p * 2.4));
      t.el.style.transform =
        `perspective(1100px) translate3d(${(toMiddle * t.pull * k).toFixed(1)}px, ${(t.drop * k).toFixed(1)}px, ${(-t.depth * k).toFixed(1)}px) ` +
        `rotateX(${(t.tip * k).toFixed(2)}deg) rotateY(${(t.turn * k).toFixed(2)}deg)`;
    };

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      const follow = last ? 1 - Math.exp(-dt * 16) : 1;
      last = now;
      const vh = window.innerHeight;
      const left = document.documentElement.scrollHeight - vh - window.scrollY;
      const middle = root.getBoundingClientRect();
      const cx = middle.left + middle.width / 2;
      let moving = false;

      // read every position first, then write
      const rects = tiles.map((t) => (t.landed ? null : t.cell.getBoundingClientRect()));
      tiles.forEach((t, i) => {
        const r = rects[i];
        if (!r) return;
        // near the end of the page a tile may never rise to LAND: land it where it can reach
        const end = Math.max(LAND, (r.top - left) / vh + 0.02);
        const start = Math.max(ENTER - t.delay, end + 0.1);
        const goal = Math.min(1, Math.max(0, (start - r.top / vh) / (start - end)));
        if (t.auto) {
          t.p = Math.min(1, t.p + dt / (0.7 + t.delay * 4));
          moving = true;
        } else if (goal > t.p) t.p += (goal - t.p) * follow;
        if (t.p > 0.995 || r.bottom < 0) return land(t);
        if (goal - t.p > 0.002) moving = true;
        draw(t, cx - (r.left + r.width / 2));
      });
      if (moving) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    // reaching a tile with the keyboard puts it in place at once
    const onFocus = (e: FocusEvent) => {
      const t = tiles.find((x) => x.cell.contains(e.target as Node));
      if (t && !t.landed) land(t);
    };

    // put every tile at its start, then launch the ones on screen; during a page
    // transition, only once the curtain has lifted
    frame(performance.now());
    const launch = () => {
      for (const t of tiles) t.auto = t.cell.getBoundingClientRect().top < window.innerHeight;
      kick();
    };
    const html = document.documentElement.classList;
    if (html.contains("is-leaving") || html.contains("is-entering")) window.addEventListener("dvpl:revealed", launch, { once: true });
    else launch();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    root.addEventListener("focusin", onFocus);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("dvpl:revealed", launch);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      root.removeEventListener("focusin", onFocus);
      tiles.forEach(land);
    };
  }, [projects]);

  return (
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
  );
}
