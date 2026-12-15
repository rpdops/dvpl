"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { WindowItem } from "@/components/ui/WindowGrid";

/**
 * Hold-and-slide photographs: one faces you, its neighbours turn away on
 * either side. Hold and drag (or swipe), click a neighbour, use a dot, or use
 * the arrow keys. It loops, always settles on a photograph, and never moves
 * by itself. Every photograph on show keeps its name under it.
 *
 * Before JavaScript runs it is a plain row that scrolls sideways.
 *
 * Written for this site from the owner's screenshots of a UI demo: same idea,
 * none of its code, no added libraries.
 */

const TILT = 14; // degrees a neighbour turns
const DEPTH = 1.5; // perspective, in photo widths: smaller is more dramatic
const GAP = 16; // px between photographs
const DRAG = 6; // px of movement before a press counts as a drag

const rad = (TILT * Math.PI) / 180;
/** how wide a turned photograph looks, as a share of its real width */
const TURNED = (Math.cos(rad) * DEPTH) / (DEPTH + Math.sin(rad));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

export function LandmarkSlider({ items, label }: { items: WindowItem[]; label: string }) {
  const stage = useRef<HTMLUListElement>(null);
  const go = useRef<(to: number | "next" | "prev") => void>(() => {});
  const [active, setActive] = useState(0);
  const n = items.length;

  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const slides = Array.from(root.children) as HTMLElement[];
    root.classList.add("is-live");

    let width = 0;
    let pos = 0; // the photograph facing you; fractions are in between
    let target = 0;
    let raf = 0;
    let last = 0;

    const draw = () => {
      slides.forEach((el, i) => {
        const d = mod(i - pos + n / 2, n) - n / 2; // places from the centre, the short way round
        const turn = clamp(d, -1, 1);
        el.style.transform = `translateX(${(d * (width * TURNED + GAP)).toFixed(2)}px)`;
        el.style.opacity = clamp(2 - Math.abs(d), 0, 1).toFixed(3);
        el.style.setProperty("--turn", turn.toFixed(4));
        el.style.setProperty("--far", Math.abs(turn).toFixed(4));
        el.style.setProperty("--nudge", `${(Math.max(0, turn) * (1 - TURNED) * width).toFixed(1)}px`);
        const pane = el.querySelector<HTMLElement>(".slider__pane")!;
        // hinged on the outer edge, so the inner edge is the one that recedes
        pane.style.transformOrigin = `${d < 0 ? 0 : 100}% 50%`;
        pane.style.transform = turn ? `perspective(${(width * DEPTH).toFixed(0)}px) rotateY(${(-turn * TILT).toFixed(3)}deg)` : "";
        el.classList.toggle("is-front", i === mod(Math.round(pos), n));
      });
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos += (target - pos) * (1 - Math.exp(-dt * 9));
      if (Math.abs(target - pos) < 0.001) pos = target;
      draw();
      raf = pos === target ? 0 : requestAnimationFrame(tick);
    };
    const settle = (to: number) => {
      target = to;
      setActive(mod(to, n));
      if (calm.matches) {
        pos = to;
        draw();
      } else if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    go.current = (to) => {
      if (to === "next") settle(Math.round(target) + 1);
      else if (to === "prev") settle(Math.round(target) - 1);
      else settle(Math.round(target) + mod(to - Math.round(target) + Math.floor(n / 2), n) - Math.floor(n / 2));
    };

    /* hold and slide */
    let held: { id: number; x: number; from: number; moved: boolean } | null = null;
    let trail: { x: number; t: number }[] = [];
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      held = { id: e.pointerId, x: e.clientX, from: pos, moved: false };
      trail = [{ x: e.clientX, t: e.timeStamp }];
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.moved) {
        if (Math.abs(e.clientX - held.x) < DRAG) return;
        held = { ...held, x: e.clientX, from: pos, moved: true };
        cancelAnimationFrame(raf);
        raf = 0;
        root.setPointerCapture(e.pointerId);
        root.classList.add("is-held"); // links stop taking the pointer, so letting go never opens one
      }
      trail = [...trail.filter((p) => e.timeStamp - p.t < 90), { x: e.clientX, t: e.timeStamp }];
      pos = held.from - (e.clientX - held.x) / (width * TURNED + GAP);
      draw();
      setActive(mod(Math.round(pos), n));
    };
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const { moved } = held;
      held = null;
      if (moved) {
        const first = trail.find((p) => e.timeStamp - p.t < 120);
        const speed = first && e.timeStamp > first.t ? (first.x - e.clientX) / (e.timeStamp - first.t) / width : 0; // photos per ms
        settle(Math.round(pos + clamp(speed * 180, -1.5, 1.5)));
        setTimeout(() => root.classList.remove("is-held"), 0);
        return;
      }
      if (e.type === "pointercancel") return;
      const front = root.querySelector(".is-front .slider__pane")!.getBoundingClientRect();
      if (e.clientX < front.left) go.current("prev");
      else if (e.clientX > front.right) go.current("next");
    };
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

    const sizer = new ResizeObserver(() => {
      width = slides[0].offsetWidth;
      draw();
    });
    sizer.observe(slides[0]);
    width = slides[0].offsetWidth;
    draw();

    return () => {
      cancelAnimationFrame(raf);
      sizer.disconnect();
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root.classList.remove("is-live", "is-held");
      for (const el of slides) {
        el.removeAttribute("style");
        el.querySelector(".slider__pane")!.removeAttribute("style");
      }
    };
  }, [n]);

  // a photograph reached with the Tab key comes to the front
  useEffect(() => {
    const root = stage.current;
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (el.matches(":focus-visible")) go.current(Array.from(root!.children).indexOf(el.closest("li")!));
    };
    root?.addEventListener("focusin", onFocus);
    return () => root?.removeEventListener("focusin", onFocus);
  }, []);

  return (
    <div
      className="slider mt-8"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        go.current(e.key === "ArrowRight" ? "next" : "prev");
      }}
    >
      <ul ref={stage} className="slider__stage">
        {items.map((it) => (
          <li key={it.title} className="slider__slide">
            <Link href={it.href ?? "/projects/"} draggable={false}>
              <span className="slider__pane">
                <img src={it.src} alt={it.alt} draggable={false} decoding="async" />
              </span>
              <span className="slider__cap">
                {it.title}
                {it.note && <span> · {it.note}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="slider__dots">
        {items.map((it, i) => (
          <button key={it.title} type="button" aria-label={it.title} aria-current={i === active || undefined} onClick={() => go.current(i)} />
        ))}
      </div>
    </div>
  );
}
