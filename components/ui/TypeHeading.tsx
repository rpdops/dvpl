"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isFast, trackScrollSpeed } from "@/lib/scrollSpeed";

const PACE = 15; // ms a letter: about two seconds for a three-line heading
const HURRY = 6; // ms a letter when it is reached on a hard scroll
const BREATH = 9; // a comma or full stop takes as long as this many letters

/**
 * A heading that types itself once, with a blue caret, when it comes on screen.
 *
 * The whole text is always laid out (letters still to come are transparent),
 * so lines never re-wrap and nothing below moves. It is complete from the
 * start without JavaScript, with reduced motion, for screen readers, and if
 * the visitor has already scrolled past it.
 */
export function TypeHeading({ text, id, className }: { text: string; id?: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(text.length);

  // blank it before the first paint, but only if it is still further down the page
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().bottom > 0) setShown(0);
  }, [text]);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const untrack = trackScrollSpeed();
    let raf = 0;
    let n = 0;

    const finish = () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      setShown(text.length);
    };
    const type = () => {
      const pace = isFast() ? HURRY : PACE;
      let last = performance.now();
      let owed = 0;
      const step = (now: number) => {
        owed += now - last;
        last = now;
        for (;;) {
          const cost = pace * (/[,.]/.test(text[n - 1] ?? "") ? BREATH : 1);
          if (owed < cost || n >= text.length) break;
          owed -= cost;
          n++;
        }
        setShown(n);
        if (n < text.length) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        if (e.boundingClientRect.bottom < 0) finish(); // jumped straight past it
        else type();
      },
      // starts when the first line is properly on screen; the huge top margin
      // means a heading above the screen counts too, so a jump is never missed
      { rootMargin: "1000000px 0px -12% 0px" },
    );
    seen.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      untrack();
    };
  }, [text]);

  const typing = shown < text.length;
  return (
    <h2 ref={ref} id={id} className={`typed ${className ?? ""}`} aria-label={typing ? text : undefined} data-reveal="type">
      {typing ? (
        <>
          <span className={shown ? "typed__on" : undefined}>{text.slice(0, shown)}</span>
          <span className="typed__off">{text.slice(shown)}</span>
        </>
      ) : (
        text
      )}
    </h2>
  );
}
