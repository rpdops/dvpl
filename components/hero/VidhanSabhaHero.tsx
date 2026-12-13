"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FrameState, Hologram } from "@/lib/hologram/engine";

const LABELS = [
  { key: "wingA", title: "Wing A", sub: "Assembly secretariat" },
  { key: "wingB", title: "Wing B", sub: "Main chamber · Central Hall" },
  { key: "wingC", title: "Wing C", sub: "Ministers’ offices" },
];

/**
 * Progressive enhancement: all text is server-rendered HTML. The WebGL
 * engine is code-split and loaded after mount; without WebGL a static 2D
 * projection of the same cloud is drawn instead.
 */
export function VidhanSabhaHero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const pointsOut = useRef<HTMLSpanElement>(null);
  const idName = useRef<HTMLParagraphElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const [mode, setMode] = useState<"webgl" | "static" | "pending">("pending");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const el = section.current;
    const cv = canvas.current;
    if (!el || !cv) return;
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

    const onFrame = (s: FrameState) => {
      if (meter.current) meter.current.style.transform = `scaleX(${s.progress.toFixed(4)})`;
      if (readout.current) readout.current.textContent = `View elevation ${s.elevationDeg.toFixed(1)}°`;
      if (pointsOut.current) pointsOut.current.textContent = `${s.points.toLocaleString("en-IN")} points`;
      if (idName.current) idName.current.style.opacity = String(0.4 + 0.6 * Math.min(1, s.progress * 1.4));
      LABELS.forEach((l, i) => {
        const node = labels.current[i];
        const p = s.project(l.key);
        if (!node || !p) return;
        node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y - 40).toFixed(1)}px, 0)`;
        // labels describe massing: they arrive as the view tilts up
        const k = Math.min(1, Math.max(0, (s.progress - 0.35) / 0.35));
        node.style.opacity = p.behind ? "0" : String(k * k * (3 - 2 * k));
      });
    };

    const progressFromScroll = () => {
      const r = el.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      return range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 1;
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        engine?.setProgress(progressFromScroll());
      });
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      engine?.dispose();
      engine = null;
      drawStatic();
    };

    if (!hasWebGL) {
      drawStatic();
    } else {
      import("@/lib/hologram/engine")
        .then(async ({ createHologram }) => {
          const { detectTier } = await import("@/lib/hologram/perf");
          if (disposed) return;
          const forcedTier = new URLSearchParams(location.search).has("tier");
          engine = createHologram({ canvas: cv, observe: el, config: detectTier(), reducedMotion, forcedTier, onFrame });
          // debug hook for visual tests: ?p=0.5 pins progress
          const pinned = new URLSearchParams(location.search).get("p");
          if (pinned !== null) engine.setProgress(Number(pinned), true);
          else {
            engine.setProgress(progressFromScroll());
            window.addEventListener("scroll", onScroll, { passive: true });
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
    <section ref={section} className={`hero ${reduced ? "hero--static" : ""}`} data-tone="dark" aria-labelledby="hero-title">
      <div className="hero__stage">
        <canvas
          ref={canvas}
          className="hero__canvas"
          aria-hidden="true"
          style={{ visibility: mode === "static" ? "hidden" : "visible" }}
        />
        {mode === "static" && <canvas ref={fallback} className="hero__fallback" aria-hidden="true" />}
        <div className="hero__vignette" />

        {LABELS.map((l, i) => (
          <div
            key={l.key}
            ref={(n) => {
              labels.current[i] = n;
            }}
            className="hero__label mono"
            aria-hidden="true"
            style={{ opacity: 0 }}
          >
            {l.title}
            <span>{l.sub}</span>
          </div>
        ))}

        <div className="hero__ui">
          <p className="hero__kicker mono">Dee Vee Projects Limited · Infrastructure · Realty · Mining</p>

          <p className="hero__plan mono">
            {reduced ? "Elevation view" : "Scroll: plan → elevation"}
            <br />
            Procedural point-cloud model
            <br />
            Architectural approximation
          </p>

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
            <p className="mono" style={{ color: "#9fb0c4" }}>
              Landmark infrastructure project
            </p>
            <p ref={idName} className="hero__id-name" style={{ opacity: reduced ? 1 : 0.4 }}>
              Chhattisgarh Vidhan Sabha
            </p>
            <dl className="hero__id-rows mono">
              <dt>Location</dt>
              <dd>Nava Raipur, Chhattisgarh</dd>
              <dt>Inaugurated</dt>
              <dd>1 November 2025</dd>
            </dl>
            <div className="hero__meter" aria-hidden="true">
              <i ref={meter} />
            </div>
            <p className="hero__readout mono" aria-hidden="true">
              <span ref={readout}>View elevation 90.0°</span>
              <span ref={pointsOut}>{mode === "static" ? "Static view" : ""}</span>
            </p>
            <Link className="arrow mono" href="/projects/chhattisgarh-vidhan-sabha/" style={{ marginTop: 12, color: "#fff" }}>
              Project record
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
