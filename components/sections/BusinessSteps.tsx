"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { clamp01, pageTop, pinFit, scrubWall } from "@/lib/scrubWall";

export interface Business {
  id: string;
  name: string;
  href: string;
  line: string;
  image: string;
  imageAlt: string;
}

/**
 * The three businesses as steps on one blue line. The line draws itself as
 * the page scrolls; when it reaches a step its number pops up, its picture
 * drops in from above and its text rises from below. Pinned briefly while
 * this happens if it all fits on screen. On phones the line runs down the
 * side and nothing is pinned.
 *
 * Everything follows scroll position, so a hard scroll cannot skip it. With
 * reduced motion, or without JavaScript, all three are simply there.
 *
 * Written for this site from the owner's screenshots of a UI demo: same idea,
 * none of its code, no added libraries.
 */

const SPAN = 0.16; // share of the line it takes one step to arrive
const LEAD = 0.1; // a little scroll before the first one
const TRAVEL = 70; // px the picture and text move

export function BusinessSteps({ items, children }: { items: readonly Business[]; children?: React.ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = scene.current;
    const held = stage.current;
    const track = body.current;
    if (!box || !held || !track || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const steps = Array.from(track.querySelectorAll<HTMLElement>(".trio__step")).map((el) => ({ el, at: 0 }));
    const fit = pinFit(held);
    box.classList.add("is-live");

    const stop = scrubWall({
      root: box,
      measure: () => {
        const { pinned, top, vh } = fit();
        box.classList.toggle("is-pinned", pinned);
        const across = steps.length > 1 && steps[1].el.offsetTop === steps[0].el.offsetTop;
        for (const s of steps) s.at = across ? s.el.offsetLeft / track.offsetWidth : s.el.offsetTop / track.offsetHeight;
        const y = pageTop(box);
        if (pinned) return { start: y - vh * 0.75, end: y - top + (box.offsetHeight - held.offsetHeight) * 0.92 };
        return { start: pageTop(track) - vh * 0.8, end: pageTop(track) + track.offsetHeight - vh * 0.8 };
      },
      draw: (p) => {
        const reach = p * (1 + LEAD) - LEAD;
        box.classList.toggle("is-whole", p === 1);
        track.style.setProperty("--reach", clamp01(reach).toFixed(4));
        for (const s of steps) {
          const k = p === 1 ? 1 : clamp01((reach - s.at) / SPAN);
          const eased = 1 - (1 - k) * (1 - k);
          s.el.style.setProperty("--in", eased.toFixed(4));
          s.el.style.setProperty("--off", `${((1 - eased) * TRAVEL).toFixed(1)}px`);
        }
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live", "is-pinned", "is-whole");
      held.style.top = "";
      track.removeAttribute("style");
      for (const s of steps) s.el.removeAttribute("style");
    };
  }, [items]);

  return (
    <div ref={scene} className="trio">
      <div ref={stage} className="trio__stage">
        {children}
        <div className="trio__wrap">
          <div ref={body} className="trio__body">
            <div className="trio__line" aria-hidden />
            <ol>
              {items.map((v, i) => (
                <li key={v.id} className="trio__step">
                  <Link href={v.href}>
                    <span className="trio__img">
                      <img src={v.image} alt={v.imageAlt} decoding="async" />
                    </span>
                    <span className="trio__n" aria-hidden>
                      {i + 1}
                    </span>
                    <span className="trio__text">
                      <strong>{v.name}</strong>
                      <span>{v.line}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <div className="trio__run" />
    </div>
  );
}
