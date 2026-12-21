"use client";

import { useEffect, useRef } from "react";
import { EVARAA } from "./data";
import { ConstructionScene, SkyScene } from "./Visuals";

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 before a, 1 after b */
const ramp = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * The tower, told with the scroll: above the clouds at dawn, down to the
 * neighbourhood, the site at dusk while it is built, then the finished tower
 * at twilight. Scroll progress is the single source of truth; a short rAF
 * follow eases towards it and writes opacity/scale straight to the layers.
 */
export function Hero() {
  const run = useRef<HTMLElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const words = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = run.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target = 0;
    let cur = -1;
    let raf = 0;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      target = span > 0 ? clamp(-r.top / span) : 0;
    };

    const paint = (p: number) => {
      const L = layers.current;
      // opacity of each scene
      const sky = 1 - ease(ramp(p, 0.2, 0.32));
      const aerial = ease(ramp(p, 0.2, 0.32)) * (1 - ease(ramp(p, 0.5, 0.6)));
      const build = ease(ramp(p, 0.5, 0.6)) * (1 - ease(ramp(p, 0.72, 0.84)));
      const tower = ease(ramp(p, 0.72, 0.84));
      const op = [sky, aerial, build, tower];
      // scale: into the clouds, down onto the site, settle on the tower
      const z = calm
        ? [1, 1, 1, 1]
        : [1 + ease(ramp(p, 0, 0.32)) * 0.5, 1.28 - ease(ramp(p, 0.18, 0.58)) * 0.28, 1.08 - ease(ramp(p, 0.5, 0.84)) * 0.08, 1.14 - ease(ramp(p, 0.72, 1)) * 0.14];
      L.forEach((l, i) => {
        if (!l) return;
        l.style.opacity = op[i].toFixed(3);
        l.style.visibility = op[i] < 0.002 ? "hidden" : "visible";
        const media = l.firstElementChild as HTMLElement | null;
        if (media) media.style.transform = `scale(${z[i].toFixed(4)})`;
      });
      if (words.current) {
        const w = ramp(p, 0.02, 0.16);
        words.current.style.opacity = (1 - w).toFixed(3);
        words.current.style.transform = calm ? "" : `translateY(${(-w * 60).toFixed(1)}px)`;
      }
      if (hint.current) hint.current.style.opacity = (1 - ramp(p, 0, 0.05)).toFixed(3);
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };

    const tick = () => {
      raf = 0;
      if (cur < 0 || calm) cur = target;
      else cur += (target - cur) * 0.14;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      paint(cur);
      if (cur !== target) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const set = (i: number) => (n: HTMLDivElement | null) => {
    layers.current[i] = n;
  };

  return (
    <section ref={run} id="tower" className="ev-hero" aria-label="The tower">
      <div className="ev-hero__stage">
        <div ref={set(0)} className="ev-layer">
          <div className="ev-media">
            <SkyScene />
          </div>
          <div ref={words} className="ev-hero__words">
            <p className="ev-eyebrow">Naya Raipur · Chhattisgarh</p>
            <h1 className="ev-hero__mark">{EVARAA.wordmark}</h1>
            <p className="ev-hero__by">{EVARAA.byline}</p>
            <p className="ev-hero__tag">{EVARAA.tagline}</p>
          </div>
          <span className="ev-tag ev-tag--br">Illustrative</span>
        </div>

        <div ref={set(1)} className="ev-layer" style={{ opacity: 0, visibility: "hidden" }}>
          <div className="ev-media">
            <img src={EVARAA.images.aerial} alt="Evaraa from above: towers around a central garden, villas in front, illustrative render" />
          </div>
          <div className="ev-scrim ev-scrim--bl" />
          <p className="ev-caption">
            <span className="ev-eyebrow">The neighbourhood</span>
            {EVARAA.location.caption}
          </p>
          <span className="ev-tag ev-tag--br">Illustrative render</span>
        </div>

        <div ref={set(2)} className="ev-layer" style={{ opacity: 0, visibility: "hidden" }}>
          <div className="ev-media">
            <ConstructionScene />
          </div>
          <div className="ev-scrim ev-scrim--bl" />
          <p className="ev-caption">
            <span className="ev-eyebrow">Rising</span>
            Floor by floor, from the ground up.
          </p>
          <span className="ev-tag ev-tag--br">Illustrative</span>
        </div>

        <div ref={set(3)} className="ev-layer" style={{ opacity: 0, visibility: "hidden" }}>
          <div className="ev-media">
            <img src={EVARAA.images.tower} alt="Evaraa towers lit at twilight above a tree-lined boulevard, illustrative render" />
          </div>
          <div className="ev-scrim ev-scrim--bl" />
          <p className="ev-caption">
            <span className="ev-eyebrow">Complete</span>
            {EVARAA.floors} floors. Four homes on each.
          </p>
          <span className="ev-tag ev-tag--br">Illustrative render</span>
        </div>

        <div ref={hint} className="ev-hero__hint" aria-hidden>
          <span>Scroll</span>
          <i />
        </div>
        <div className="ev-progress" aria-hidden>
          <div ref={bar} className="ev-progress__bar" />
        </div>
      </div>
    </section>
  );
}
