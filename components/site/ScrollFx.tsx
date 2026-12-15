"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isFast, trackScrollSpeed } from "@/lib/scrollSpeed";

/**
 * Site-wide 2D scroll animation, driven by data attributes in the markup:
 *
 *   data-reveal="up | mask | rule | stagger | map | asm"   reveal once in view
 *   data-parallax                                          image drifts inside its frame
 *   data-count="240"                                       number counts up once
 *
 * Nothing is hidden until this runs (it sets html.fx), and nothing runs under
 * prefers-reduced-motion, so the page always reads without it.
 *
 * Reveals are short and start just before content reaches the screen. On a
 * hard scroll they are skipped (is-instant: shown at once), and anything a
 * fling carries past the screen unseen is shown too, so content is never
 * left hidden or still animating when the visitor arrives at it.
 */
export function ScrollFx() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.classList.add("fx");

    // a page transition is still running: start once the curtain has lifted,
    // so reveals play in view instead of under the curtain
    let stop: (() => void) | undefined;
    const start = () => {
      stop = run(root);
    };
    if (root.classList.contains("is-leaving") || root.classList.contains("is-entering")) {
      window.addEventListener("dvpl:revealed", start, { once: true });
      return () => {
        window.removeEventListener("dvpl:revealed", start);
        stop?.();
      };
    }
    start();
    return () => stop?.();
  }, [pathname]);

  return null;
}

/** Tag, observe and animate the current page; returns a cleanup. */
function run(root: HTMLElement) {
  {

    /* reveal. Masked elements are clipped to nothing, and Chrome's
       IntersectionObserver counts clip-path, so they are watched through
       their parent. */
    // common patterns are tagged here, so pages need no extra markup
    const tag = (sel: string, kind: string) =>
      document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
        if (!el.dataset.reveal && !el.closest("[data-reveal]")) el.dataset.reveal = kind;
      });
    tag("main .phead h1, main section h2.h2, main section h2.h1", "mask");
    tag("main .phead .lead, main section .lead, main .figure, main .quote:not(.desk__quote), main .form", "up");
    // (not the filterable directory: React owns and redraws that list)
    tag("main .results:not(.results--live), main .steps, main .people, main .archive, main .metrics, main .doctable tbody, main .caplist, main .gallery, main .spec", "stagger");

    const untrack = trackScrollSpeed();
    const targets = new Map<Element, HTMLElement[]>();
    const show = (t: Element, instant: boolean) => {
      for (const el of targets.get(t) ?? []) {
        if (instant) el.classList.add("is-instant");
        el.classList.add("is-in");
        el.querySelectorAll<HTMLElement>("[data-count]").forEach((c) => countUp(c, instant));
        if (el.hasAttribute("data-count")) countUp(el, instant);
      }
      targets.delete(t);
      reveal.unobserve(t);
    };
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) show(e.target, isFast());
      },
      { rootMargin: "0px 0px 8% 0px", threshold: 0 },
    );
    // content a fling carried past (or that sits above a deep link) is shown as is
    const sweep = () => {
      for (const t of [...targets.keys()]) if (t.getBoundingClientRect().bottom < 0) show(t, true);
    };
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    for (const el of els) {
      // stagger order comes from CSS (nth-child): writing styles here would race React's hydration
      if (el.dataset.reveal === "asm") el.querySelectorAll<HTMLElement>(".asm__item").forEach((c, i) => c.style.setProperty("--d", String(Math.min(i, 3) * 90)));
      const t = el.dataset.reveal === "mask" && el.parentElement ? el.parentElement : el;
      targets.set(t, [...(targets.get(t) ?? []), el]);
      reveal.observe(t);
    }
    sweep();

    /* parallax: only for frames currently on screen */
    const live = new Set<HTMLElement>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) live.add(el);
          else live.delete(el);
        }
        tick();
      },
      { rootMargin: "80px 0px" },
    );
    document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => watch.observe(el));
    let raf = 0;
    const update = () => {
      raf = 0;
      sweep();
      const vh = window.innerHeight;
      for (const el of live) {
        const r = el.getBoundingClientRect();
        const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
        el.style.setProperty("--py", Math.max(-1, Math.min(1, p)).toFixed(3));
      }
    };
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);

    return () => {
      untrack();
      reveal.disconnect();
      watch.disconnect();
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
      if (raf) cancelAnimationFrame(raf);
    };
  }
}

function countUp(el: HTMLElement, instant = false) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to) || el.dataset.counted) return;
  el.dataset.counted = "1";
  if (instant) {
    el.textContent = to.toLocaleString("en-IN");
    return;
  }
  const t0 = performance.now();
  const dur = 900;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(to * e).toLocaleString("en-IN");
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}
