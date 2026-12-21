"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EVARAA, type Photo, type TourStep } from "./data";
import type { View } from "./scene";

/* ════════════════════════════════════════════════════════════════════
   The guided tour: DVPL's renders, flights through the 3D tower and
   room photographs, cut together. A photo fades in over the 3D scene;
   while it is up, the camera is already flying to the next 3D shot, so
   when the photo fades out the scene is moving.
   Also the photo viewer used for renders and rooms outside the tour.
   ════════════════════════════════════════════════════════════════════ */

const STEPS = EVARAA.tour;
const photoOf = (s: TourStep): (Photo & { room: boolean }) | null =>
  s.kind === "photo" ? { ...EVARAA.renders[s.photo], room: false } : s.kind === "room" ? { ...EVARAA.rooms[s.photo], room: true } : null;
const viewOf = (s: TourStep): View | null =>
  s.kind === "tower"
    ? { mode: "tower", floor: EVARAA.defaultFloor, home: null }
    : s.kind === "floor"
      ? { mode: "floor", floor: s.floor, home: null }
      : s.kind === "home"
        ? { mode: "home", floor: s.floor, home: s.home }
        : null;
/** every distinct picture the tour shows, one layer each */
const LAYERS = Array.from(new Set(STEPS.map((s) => photoOf(s)?.src).filter(Boolean) as string[]));
const PREROLL = 2.4; // seconds before a photo ends that the next flight starts

type TourProps = {
  onView: (v: View) => void;
  onTouring: (on: boolean) => void;
  onClose: (explore: boolean) => void;
  onBook: () => void;
};

export function Tour({ onView, onTouring, onClose, onBook }: TourProps) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0); // seconds into this step
  const tRef = useRef(0);
  const prerolled = useRef(-1);
  const step = STEPS[i];
  const photo = photoOf(step);
  const last = i === STEPS.length - 1;

  useEffect(() => {
    onTouring(true);
    return () => onTouring(false);
  }, [onTouring]);

  // entering a step: 3D steps set the view (unless the previous photo already started the flight)
  useEffect(() => {
    tRef.current = 0;
    setT(0);
    const v = viewOf(step);
    if (v && prerolled.current !== i) onView(v);
    if (!v && i === 0) onView({ mode: "tower", floor: EVARAA.defaultFloor, home: null });
  }, [i, step, onView]);

  // the clock: advance, and pre-roll the next flight under a photo
  useEffect(() => {
    if (!playing || last) return;
    let prev = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - prev) / 1000;
      prev = now;
      const nx = (tRef.current += dt);
      setT(nx);
      const next = STEPS[i + 1];
      const nv = next && viewOf(next);
      if (photo && nv && nx >= step.seconds - PREROLL && prerolled.current !== i + 1) {
        prerolled.current = i + 1;
        onView(nv);
      }
      if (nx >= step.seconds) {
        window.clearInterval(id);
        setI(i + 1);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, i, step, photo, last, onView]);

  const goTo = useCallback((k: number) => {
    prerolled.current = -1;
    setI(Math.max(0, Math.min(STEPS.length - 1, k)));
  }, []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goTo(i + 1);
      else if (e.key === "ArrowLeft") goTo(i - 1);
      else if (e.key === " ") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose(false);
      }
    };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [i, goTo, onClose]);

  const title = photo ? photo.title : "title" in step ? step.title : "";
  const line = photo ? photo.line : "line" in step ? step.line : "";
  const tag = photo ? (photo.room ? "Illustrative interior · stand-in photograph" : "Illustrative render · DVPL") : step.kind === "end" ? "" : "Live 3D model";

  return (
    <div className="ev3-tour" data-playing={playing ? "" : undefined} data-end={last ? "" : undefined} role="region" aria-label="Guided tour of Evaraa">
      <div className="ev3-tour__bars" aria-hidden />
      {LAYERS.map((src) => (
        <div key={src} className="ev3-shot" data-on={photo?.src === src ? "" : undefined} aria-hidden={photo?.src !== src}>
          <img src={src} alt="" />
        </div>
      ))}
      <div className="ev3-tour__veil" data-on={photo || last ? "" : undefined} aria-hidden />

      <ol className="ev3-tour__steps" aria-label="Tour progress">
        {STEPS.map((s, k) => (
          <li key={k}>
            <button
              type="button"
              onClick={() => goTo(k)}
              aria-label={`Chapter ${k + 1}: ${s.eyebrow}`}
              aria-current={k === i ? "step" : undefined}
              style={{ ["--fill" as string]: k < i ? 1 : k === i ? (last ? 1 : Math.min(1, t / Math.max(0.1, s.seconds))) : 0 }}
            />
          </li>
        ))}
      </ol>

      <div className="ev3-tour__cap" key={i} aria-live="polite">
        <span className="ev-eyebrow">
          {String(i + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")} · {step.eyebrow}
        </span>
        <h2 className="ev3-tour__title">{title}</h2>
        <p className="ev3-tour__line">{line}</p>
        {tag && <p className="ev3-tour__tag">{tag}</p>}
        {last && (
          <div className="ev3-tour__end">
            <button type="button" className="ev-btn ev-btn--solid" onClick={onBook}>
              Book a visit <span aria-hidden>→</span>
            </button>
            <button type="button" className="ev-btn ev-btn--ghost" onClick={() => onClose(true)}>
              Explore on your own <span aria-hidden>→</span>
            </button>
            <button type="button" className="ev-back" onClick={() => goTo(0)}>
              Watch again
            </button>
          </div>
        )}
      </div>

      <div className="ev3-tour__ctl">
        <button type="button" onClick={() => goTo(i - 1)} disabled={i === 0} aria-label="Previous">
          ←
        </button>
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Play"} disabled={last}>
          {playing ? "❚❚" : "▶"}
        </button>
        <button type="button" onClick={() => goTo(i + 1)} disabled={last} aria-label="Next">
          →
        </button>
        <button type="button" className="ev3-tour__x" onClick={() => onClose(false)}>
          Exit tour
        </button>
      </div>
    </div>
  );
}

/* ── photo viewer: renders or rooms, full screen, with a slow drift ── */
type ViewerProps = { list: Photo[]; start: number; tag: string; onClose: () => void };

export function PhotoViewer({ list, start, tag, onClose }: ViewerProps) {
  const [i, setI] = useState(start);
  const box = useRef<HTMLDivElement>(null);
  const step = useCallback((d: number) => setI((k) => (k + d + list.length) % list.length), [list.length]);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>(".ev3-viewer__x")?.focus();
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", on, true);
    return () => {
      window.removeEventListener("keydown", on, true);
      back?.focus?.();
    };
  }, [onClose, step]);

  const p = list[i];
  return (
    <div className="ev3-viewer" ref={box} role="dialog" aria-modal="true" aria-label={`${p.title}, ${i + 1} of ${list.length}`}>
      {list.map((q, k) => (
        <div key={q.src} className="ev3-shot" data-on={k === i ? "" : undefined} aria-hidden={k !== i}>
          <img src={q.src} alt={k === i ? `${q.title}. ${tag}` : ""} />
        </div>
      ))}
      <div className="ev3-tour__veil" data-on="" aria-hidden />
      <div className="ev3-tour__cap" key={i}>
        <span className="ev-eyebrow">
          {String(i + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
        </span>
        <h2 className="ev3-tour__title">{p.title}</h2>
        <p className="ev3-tour__line">{p.line}</p>
        <p className="ev3-tour__tag">{tag}</p>
      </div>
      <div className="ev3-viewer__thumbs">
        {list.map((q, k) => (
          <button key={q.src} type="button" onClick={() => setI(k)} aria-label={q.title} aria-current={k === i ? "true" : undefined}>
            <img src={q.src} alt="" />
          </button>
        ))}
      </div>
      <div className="ev3-tour__ctl">
        <button type="button" onClick={() => step(-1)} aria-label="Previous photo">
          ←
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next photo">
          →
        </button>
        <button type="button" className="ev3-tour__x ev3-viewer__x" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
