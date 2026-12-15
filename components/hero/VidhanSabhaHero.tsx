"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Hologram } from "@/lib/hologram/engine";

/**
 * Progressive enhancement: all text is server-rendered HTML. The WebGL
 * engine is code-split and loaded after mount; without WebGL a static 2D
 * projection of the same cloud is drawn instead.
 *
 * The stage stays pinned for one more screen after the flight ends, while the
 * rest of the page (.over, in app/page.tsx) slides up over it and it dims.
 */
export function VidhanSabhaHero() {
  const section = useRef<HTMLElement>(null);
  // the part of the section not yet covered by the page sliding over it
  const open = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"webgl" | "static" | "pending">("pending");
  const [reduced, setReduced] = useState(false);
  // the last stretch of the flight arrives at the gate and the statue
  const [atGate, setAtGate] = useState(false);

  useEffect(() => {
    const el = section.current;
    const cv = canvas.current;
    const span = open.current;
    if (!el || !cv || !span) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(reducedMotion);

    let engine: Hologram | null = null;
    let disposed = false;
    let raf = 0;

    const drawStatic = async () => {
      setMode("static");
      const { renderStaticCloud } = await import("@/lib/hologram/fallback");
      if (!disposed && fallback.current) renderStaticCloud(fallback.current);
    };

    const hasWebGL = (() => {
      try {
        const t = document.createElement("canvas");
        return !!(t.getContext("webgl2") || t.getContext("webgl"));
      } catch {
        return false;
      }
    })();

    const progressFromScroll = () => {
      const r = span.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 1;
    };
    // visual tests: ?p=0.5 pins progress
    const pinned = new URLSearchParams(location.search).get("p");
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        // how far the page has slid over the stage, 0 to 1
        const over = 1 - span.getBoundingClientRect().bottom / window.innerHeight;
        el.style.setProperty("--over", reducedMotion ? "0" : Math.min(1, Math.max(0, over)).toFixed(3));
        if (pinned !== null) return;
        const p = progressFromScroll();
        engine?.setProgress(p);
        setAtGate(p > 0.86);
      });
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      engine?.dispose();
      engine = null;
      drawStatic();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (!hasWebGL) {
      drawStatic();
    } else {
      import("@/lib/hologram/engine")
        .then(async ({ createHologram }) => {
          const { detectTier } = await import("@/lib/hologram/perf");
          if (disposed) return;
          const forcedTier = new URLSearchParams(location.search).has("tier");
          engine = createHologram({ canvas: cv, observe: span, config: detectTier(), reducedMotion, forcedTier });
          if (pinned !== null) {
            engine.setProgress(Number(pinned), true);
            setAtGate(Number(pinned) > 0.86);
          } else {
            engine.setProgress(progressFromScroll());
          }
          cv.addEventListener("webglcontextlost", onLost);
          setMode("webgl");
        })
        .catch(() => drawStatic());
    }

    return () => {
      disposed = true;
      window.removeEventListener("scroll", onScroll);
      cv.removeEventListener("webglcontextlost", onLost);
      if (raf) cancelAnimationFrame(raf);
      engine?.dispose();
    };
  }, []);

  return (
    <section ref={section} className={`hero ${reduced ? "hero--static" : ""}`} aria-labelledby="hero-title">
      <div ref={open} className="hero__open" data-tone="dark" aria-hidden="true" />
      <div className="hero__stage">
        <canvas
          ref={canvas}
          className="hero__canvas"
          aria-hidden="true"
          style={{ visibility: mode === "static" ? "hidden" : "visible" }}
        />
        {mode === "static" && <canvas ref={fallback} className="hero__fallback" aria-hidden="true" />}
        <div className="hero__vignette" />

        <div className="hero__ui">
          <div className="hero__title">
            <h1 id="hero-title" className="display">
              Perform.
              <br />
              Transform.
            </h1>
            <div className="hero__links">
              <Link className="arrow" href="/projects/">
                Projects
              </Link>
              <Link className="arrow" href="/company/">
                Company
              </Link>
            </div>
          </div>

          <div className="hero__id">
            <div className="hero__card" aria-hidden={atGate}>
              <p className="hero__id-name">Chhattisgarh Vidhan Sabha</p>
              <p className="hero__id-meta">Nava Raipur · Inaugurated 1 November 2025</p>
              <Link className="arrow" href="/projects/chhattisgarh-vidhan-sabha/" tabIndex={atGate ? -1 : undefined}>
                Project record
              </Link>
            </div>
            <div className="hero__card" aria-hidden={!atGate}>
              <p className="hero__id-name">Statue of Atal Bihari Vajpayee</p>
              <p className="hero__id-meta">Unveiled at the inauguration, 1 November 2025</p>
              <Link className="arrow" href="/projects/chhattisgarh-vidhan-sabha/" tabIndex={atGate ? undefined : -1}>
                Project record
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
