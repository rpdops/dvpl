"use client";

import { useLayoutEffect, useRef } from "react";
import { clamp01, pageTop, scrubWall } from "@/lib/scrubWall";

/**
 * The inauguration, as an opening: the front of the new Vidhan Sabha parts
 * down its centre line and swings back like a pair of doors, and the assembly
 * chamber is behind it. Held on screen while it opens.
 *
 * It follows scroll position, so a hard scroll cannot skip it. With reduced
 * motion, or without JavaScript, it is simply the two photographs.
 */

interface Photo {
  src: string;
  alt: string;
  caption: string;
}

export function OpeningDoors({ outside, inside }: { outside: Photo; inside: Photo }) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = scene.current;
    const held = stage.current;
    if (!box || !held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    box.classList.add("is-live");
    const stop = scrubWall({
      root: box,
      measure: () => {
        const y = pageTop(box);
        const top = parseFloat(getComputedStyle(held).top) || 0;
        // ajar as it arrives, so it is clear there is something behind
        return { start: y - top - window.innerHeight * 0.18, end: y - top + (box.offsetHeight - held.offsetHeight) * 0.86 };
      },
      draw: (p) => {
        const k = p * p * (3 - 2 * p);
        held.style.setProperty("--swing", (k * 90).toFixed(2));
        held.style.setProperty("--open", k.toFixed(4));
        held.style.setProperty("--said", clamp01((p - 0.82) / 0.14).toFixed(3));
        held.classList.toggle("is-open", p === 1);
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live");
      held.classList.remove("is-open");
      held.removeAttribute("style");
    };
  }, []);

  return (
    <div ref={scene} className="doors">
      <div ref={stage} className="doors__stage">
        <figure className="doors__in">
          <img src={inside.src} alt={inside.alt} decoding="async" />
          <figcaption>{inside.caption}</figcaption>
        </figure>
        <figure className="doors__out">
          <img src={outside.src} alt={outside.alt} decoding="async" />
          <figcaption>{outside.caption}</figcaption>
        </figure>
        <div className="doors__door" aria-hidden>
          <img src={outside.src} alt="" />
        </div>
        <div className="doors__door doors__door--right" aria-hidden>
          <img src={outside.src} alt="" />
        </div>
      </div>
      <div className="doors__run" />
    </div>
  );
}
