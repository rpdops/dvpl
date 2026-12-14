"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Site-wide 2D scroll animation, driven by data attributes in the markup:
 *
 *   data-reveal="up | mask | rule | stagger | map | asm"   reveal once in view
 *   data-parallax                                          image drifts inside its frame
 *   data-count="240"                                       number counts up once
 *
 * Nothing is hidden until this runs (it sets html.fx), and nothing runs under
 * prefers-reduced-motion, so the page always reads without it.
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
    tag("main .phead .lead, main section .lead, main .figure, main .quote, main .form", "up");
    tag("main .results, main .steps, main .people, main .archive, main .metrics, main .doctable tbody, main .caplist, main .gallery, main .spec", "stagger");

    const targets = new Map<Element, HTMLElement[]>();
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          for (const el of targets.get(e.target) ?? []) {
            el.classList.add("is-in");
            el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp);
            if (el.hasAttribute("data-count")) countUp(el);
          }
          targets.delete(e.target);
          reveal.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0 },
    );
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    for (const el of els) {
      if (el.dataset.reveal === "stagger") Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(Math.min(i, 18))));
      if (el.dataset.reveal === "asm") el.querySelectorAll<HTMLElement>(".asm__item").forEach((c, i) => c.style.setProperty("--d", String(i * 160)));
      const t = el.dataset.reveal === "mask" && el.parentElement ? el.parentElement : el;
      targets.set(t, [...(targets.get(t) ?? []), el]);
      reveal.observe(t);
    }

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
      reveal.disconnect();
      watch.disconnect();
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
      if (raf) cancelAnimationFrame(raf);
    };
  }
}

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to) || el.dataset.counted) return;
  el.dataset.counted = "1";
  const t0 = performance.now();
  const dur = 1400;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 4);
    el.textContent = Math.round(to * e).toLocaleString("en-IN");
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}
