"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { pageTop } from "@/lib/scrubWall";
import type { Person } from "@/content/types";

/**
 * Our team: "Our team" stays in the middle of a dark full-width stage while
 * the portraits scroll past it, scattered over a grid. A portrait grows as it
 * comes in at the bottom and shrinks as it leaves under the header, always by
 * exactly as much as there is room for, so nobody is ever cut off. The title
 * inverts whatever passes behind it, and a blue tag under it names the group
 * on screen.
 *
 * Sizes follow scroll position directly, so a hard scroll cannot skip them.
 * With reduced motion it is an ordinary heading above an ordinary grid.
 *
 * Written for this site from the owner's screenshots of a Skiper UI demo
 * (a paid component): same idea, none of its code, no added libraries.
 */

export interface TeamGroup {
  id: Person["group"];
  /** "Vice presidents" */
  label: string;
  /** "Vice president": shown for people with no published title of their own */
  one: string;
  people: Person[];
}

/** Columns used by each row, per group, at five across. The first pair leaves the title clear. */
const FIVE: Record<Person["group"], number[][]> = {
  promoter: [[1, 5], [2, 4]],
  "whole-time-director": [[1, 3, 5], [2, 4]],
  director: [[1, 4], [2, 3, 5]],
  president: [[1, 4]],
  "vice-president": [[2, 3, 5], [1, 4], [2, 5]],
  "key-personnel": [[1, 3, 4], [2, 3, 5], [1, 2, 4]],
};
const THREE = [[1, 3], [1, 2], [2, 3]];

/** Grid places for everyone at five, three and two columns. Each group starts a new row. */
function places(groups: TeamGroup[]) {
  const out = new Map<string, React.CSSProperties>();
  let r5 = 1;
  let r3 = 1;
  let r2 = 1;
  for (const g of groups) {
    const five = FIVE[g.id].flatMap((cols, r) => cols.map((c) => ({ c, r })));
    const n = g.people.length;
    g.people.forEach((p, i) => {
      // anyone added beyond the hand-set rows carries on in rows of two
      const a = five[i] ?? { c: (i - five.length) % 2 ? 4 : 2, r: FIVE[g.id].length + Math.floor((i - five.length) / 2) };
      const row = Math.floor(i / 2);
      const alone = n % 2 === 1 && i === n - 1;
      out.set(p.name, {
        "--c5": a.c,
        "--r5": r5 + a.r,
        "--c3": alone ? 2 : THREE[(r3 + row) % 3][i % 2],
        "--r3": r3 + row,
        "--c2": alone ? 1 + (r2 % 2) : 1 + (i % 2),
        "--r2": r2 + row,
      } as React.CSSProperties);
    });
    r5 += Math.max(FIVE[g.id].length, FIVE[g.id].length + Math.ceil((n - five.length) / 2));
    r3 += Math.ceil(n / 2);
    r2 += Math.ceil(n / 2);
  }
  return out;
}

export function TeamScroll({ groups, title, lead }: { groups: TeamGroup[]; title: string; lead: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<string | null>(null); // group on screen; null before the first

  useLayoutEffect(() => {
    const box = root.current;
    if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = Array.from(box.querySelectorAll<HTMLElement>(".team__card")).map((el) => ({ el, y: 0, h: 1, side: "50%", was: "" }));
    let head = 92;
    let vh = 1;

    const draw = () => {
      raf = 0;
      let group: string | null = null;
      const top = window.scrollY + head;
      const bottom = window.scrollY + vh;
      for (const c of cards) {
        if (c.y < window.scrollY + vh * 0.52) group = c.el.dataset.group ?? null;
        const coming = (bottom - c.y) / c.h; // share of the card there is room for
        const going = (c.y + c.h - top) / c.h;
        const size = c.h > vh - head ? 1 : Math.max(0, Math.min(1, coming, going));
        const next = size === 1 ? "" : `scale(${size.toFixed(4)})`;
        if (next === c.was) continue;
        c.was = next;
        c.el.style.transform = next;
        c.el.style.transformOrigin = `${c.side} ${coming < going ? "0%" : "100%"}`;
      }
      setNow(group);
    };
    const measure = () => {
      head = document.querySelector<HTMLElement>(".header")?.getBoundingClientRect().bottom ?? 92;
      vh = window.innerHeight;
      const mid = box.clientWidth / 2;
      for (const c of cards) {
        const slot = c.el.parentElement as HTMLElement;
        c.y = pageTop(slot);
        c.h = slot.offsetHeight;
        // cards shrink towards the middle of the page, the middle one evenly
        const off = slot.offsetLeft + slot.offsetWidth / 2 - mid;
        c.side = Math.abs(off) < 20 ? "50%" : off < 0 ? "100%" : "0%";
      }
    };
    let raf = 0;
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const onResize = () => {
      measure();
      kick();
    };
    measure();
    draw();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    const sizes = new ResizeObserver(onResize); // pictures above can load late and move the section
    sizes.observe(document.body);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      sizes.disconnect();
      for (const c of cards) c.el.removeAttribute("style");
    };
  }, [groups]);

  const at = places(groups);
  return (
    <div ref={root} className="team">
      <div className="team__pin">
        <h2 className="team__title" id="c-lead">
          {title}
        </h2>
      </div>
      {/* its own layer, not inverted, so it can be read over any portrait */}
      <div className="team__pin team__pin--line">
        <p className={now ? "sr-only" : "team__lead"}>{lead}</p>
        {now && (
          <p className="team__now" aria-hidden>
            {now}
          </p>
        )}
      </div>
      <div className="team__grid">
        {groups.map((g) => (
          <div key={g.id} className="team__group">
            <h3 className="sr-only">{g.label}</h3>
            <ul>
              {g.people.map((p) => (
                <li key={p.name} className="team__slot" style={at.get(p.name)}>
                  <div className="team__card" data-group={g.label}>
                    {p.photo && <img src={p.photo} alt={`Portrait of ${p.name}`} loading="lazy" decoding="async" />}
                    <strong>{p.name}</strong>
                    <span>{p.role ?? (p.independent ? "Independent director" : g.one)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
