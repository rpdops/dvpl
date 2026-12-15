"use client";

import { Fragment, useLayoutEffect, useRef } from "react";
import { clamp01, pageTop, scrubWall } from "@/lib/scrubWall";

/**
 * The Director's Desk message (company page, and its first paragraph on the
 * home page), assembled word by word as the page scrolls.
 * Words wait to the right, each one a step further out and fainter than the
 * one before, and slide left into their lines in reading order.
 *
 * If the whole message and its signature fit on screen, they are pinned while
 * this happens. If not (phones), nothing is pinned: the words settle as their
 * lines come up the screen.
 *
 * Everything follows scroll position, so a hard scroll cannot skip it. With
 * reduced motion, or without JavaScript, the message is simply there.
 *
 * Written for this site from the owner's screenshots of Skiper UI's skiper72
 * (a paid component): same idea, none of its code, no added libraries.
 */

const STEP = 0.041; // how much further out each next word waits, in screen widths
const FADE = 19; // how many words ahead of the settled ones are visible
const LEAD = 4; // words still to go before the first one settles

export function DeskMessage({ paragraphs, children }: { paragraphs: string[]; children?: React.ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const quote = useRef<HTMLQuoteElement>(null);

  useLayoutEffect(() => {
    const box = scene.current;
    const held = stage.current;
    const text = quote.current;
    if (!box || !held || !text || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(text.querySelectorAll<HTMLElement>(".desk__word"));
    const was = new Array<number>(words.length).fill(-1);
    let width = 0;
    let pinned = false;
    let decided = { w: 0, h: 0, vh: 0 };
    box.classList.add("is-live");

    const stop = scrubWall({
      root: box,
      measure: () => {
        width = document.documentElement.clientWidth;
        was.fill(-1);
        const vh = window.innerHeight;
        const head = document.querySelector<HTMLElement>(".header")?.getBoundingClientRect().bottom || 92;
        const h = held.offsetHeight;
        // Decide once per layout. A phone's address bar coming and going changes
        // the height a little; that must not switch pinning on or off mid-read.
        if (decided.w !== width || decided.h !== h || Math.abs(decided.vh - vh) > 160) {
          pinned = vh - head - h >= 24;
          decided = { w: width, h, vh };
        }
        const spare = Math.max(0, vh - head - h);
        box.classList.toggle("is-pinned", pinned);
        const top = head + spare / 2;
        held.style.top = pinned ? `${Math.round(top)}px` : "";
        const y = pageTop(box);
        if (pinned) return { start: y - vh * 0.8, end: y - top + (box.offsetHeight - held.offsetHeight) * 0.92 };
        return { start: y - vh * 0.75, end: y + text.offsetHeight - vh * 0.62 };
      },
      draw: (p) => {
        const settled = p * (words.length + LEAD) - LEAD;
        box.classList.toggle("is-whole", p === 1);
        words.forEach((el, i) => {
          const away = p === 1 ? 0 : Math.min(FADE + 1, Math.max(0, i - settled)); // in words
          if (away === was[i]) return;
          was[i] = away;
          el.style.transform = away ? `translate3d(${(away * STEP * width).toFixed(1)}px, 0, 0)` : "";
          el.style.opacity = away ? clamp01(1 - away / FADE).toFixed(3) : "";
        });
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live", "is-pinned", "is-whole");
      held.style.top = "";
      for (const el of words) el.removeAttribute("style");
    };
  }, [paragraphs]);

  // a longer message is held for longer: about 1.3% of the screen height a word
  const count = paragraphs.join(" ").split(" ").length;
  return (
    <div ref={scene} className={`desk${paragraphs.length === 1 ? " desk--short" : ""}`} style={{ "--run": `${Math.round(count * 1.3)}vh` } as React.CSSProperties}>
      <div ref={stage} className="desk__stage">
        <blockquote ref={quote} className="quote desk__quote">
          {paragraphs.map((p) => (
            <p key={p.slice(0, 20)}>
              {p.split(" ").map((w, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  <span className="desk__word">{w}</span>
                </Fragment>
              ))}
            </p>
          ))}
        </blockquote>
        {children}
      </div>
      <div className="desk__run" />
    </div>
  );
}
