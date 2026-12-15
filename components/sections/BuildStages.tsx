"use client";

import { useLayoutEffect, useRef } from "react";
import { clamp01, pageTop, pinFit, scrubWall } from "@/lib/scrubWall";

/**
 * Tender to handover on a blueprint: one building goes up through the six
 * stages as the page scrolls, and each stage lights as it is reached. Held on
 * screen while that happens if it all fits; on phones the drawing stays under
 * the header and the stages scroll past it.
 *
 * All the text can be read from the start, and everything follows scroll
 * position, so a hard scroll cannot skip it. With reduced motion, or without
 * JavaScript, the building is finished and every stage is lit.
 */

const LIFT = 26; // px a part is lowered into place
const RISE = 6.3 * 31; // px the inspection level travels: the building's height

const pair = (v: string | undefined) => v?.split(",").map(Number) as [number, number] | undefined;

export function BuildStages({
  stages,
  drawing,
  children,
}: {
  stages: readonly { step: string; name: string; text: string }[];
  drawing: React.ReactNode;
  children: React.ReactNode;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const box = scene.current;
    const held = stage.current;
    const ol = list.current;
    if (!box || !held || !ol || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = Array.from(ol.children) as HTMLElement[];
    const parts = Array.from(box.querySelectorAll<SVGGraphicsElement>("[data-in], [data-out]")).map((el) => ({
      el,
      kind: el.dataset.k,
      in: pair(el.dataset.in),
      out: pair(el.dataset.out),
      was: "",
    }));
    for (const p of parts)
      if (p.kind === "draw") {
        p.el.setAttribute("pathLength", "1");
        p.el.style.strokeDasharray = "1";
      }
    const fit = pinFit(held);
    box.classList.add("is-live");

    const stop = scrubWall({
      root: box,
      measure: () => {
        // phones and small tablets: one column, each stage lit as it clears the drawing
        const stacked = rows.length > 1 && rows[1].offsetLeft === rows[0].offsetLeft;
        const { pinned, top, vh } = fit();
        const hold = pinned && !stacked;
        box.classList.toggle("is-pinned", hold);
        if (!hold) held.style.top = "";
        const y = pageTop(box);
        if (hold) return { start: y - vh * 0.6, end: y - top + (box.offsetHeight - held.offsetHeight) * 0.94 };
        const first = pageTop(ol);
        return { start: first - vh * 0.85, end: first + ol.offsetHeight - vh * 0.85 };
      },
      draw: (p) => {
        const t = p * rows.length;
        rows.forEach((el, i) => {
          const k = clamp01(t - i);
          el.style.setProperty("--k", k.toFixed(4));
          el.classList.toggle("is-on", k > 0.02);
        });
        for (const part of parts) {
          const k = part.in ? clamp01((t - part.in[0]) / (part.in[1] - part.in[0])) : 1;
          const gone = part.out ? clamp01((t - part.out[0]) / (part.out[1] - part.out[0])) : 0;
          const key = `${k.toFixed(3)} ${gone.toFixed(3)}`;
          if (key === part.was) continue;
          part.was = key;
          const s = part.el.style;
          const ease = 1 - (1 - k) ** 3;
          if (part.kind === "draw") {
            s.strokeDashoffset = (1 - k).toFixed(4);
            s.opacity = String((k ? 1 : 0) * (1 - gone));
          } else if (part.kind === "scan") {
            s.opacity = String(Math.min(1, k * 12) * (1 - gone));
            s.transform = `translateY(${(-k * RISE).toFixed(1)}px)`;
          } else {
            s.opacity = (ease * (1 - gone)).toFixed(3);
            if (part.kind === "drop") s.transform = k < 1 ? `translateY(${(-(1 - ease) * LIFT).toFixed(1)}px)` : "";
          }
        }
      },
    });
    return () => {
      stop();
      box.classList.remove("is-live", "is-pinned");
      held.style.top = "";
      for (const el of rows) {
        el.classList.remove("is-on");
        el.removeAttribute("style");
      }
      for (const { el } of parts) {
        el.removeAttribute("style");
        el.removeAttribute("pathLength");
      }
    };
  }, [stages]);

  return (
    <div ref={scene} className="build">
      <div ref={stage} className="build__stage">
        <div className="build__say">{children}</div>
        <div className="build__art">{drawing}</div>
        <ol ref={list} className="build__list">
          {stages.map((s) => (
            <li key={s.step}>
              <span className="build__n">{s.step}</span>
              <h3>{s.name}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="build__run" />
    </div>
  );
}
