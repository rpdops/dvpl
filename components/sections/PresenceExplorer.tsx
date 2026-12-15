"use client";

import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { INDIA_OUTLINE, MAP, STATE_LINES, projectLatLng } from "@/content/indiaMap";
import { clamp01, pageTop, scrubWall } from "@/lib/scrubWall";

export interface PresenceProject {
  slug: string;
  name: string;
  city: string;
  state: string;
  sector: string;
  status: "completed" | "ongoing";
  coords: [number, number];
  cover?: string;
}

interface Place {
  key: string;
  label: string;
  state: string;
  states: Set<string>;
  x: number;
  y: number;
  projects: PresenceProject[];
  completed: number;
  ongoing: number;
}

/** Cities closer than this (map units, map is 1000 wide) share one point. */
const MERGE = 13;

function groupPlaces(projects: PresenceProject[]): Place[] {
  const byCity = new Map<string, PresenceProject[]>();
  for (const p of projects) {
    const k = `${p.city}|${p.state}`;
    byCity.set(k, [...(byCity.get(k) ?? []), p]);
  }
  const cities = Array.from(byCity.values())
    .map((list) => ({ list, ...projectLatLng(list[0].coords[0], list[0].coords[1]) }))
    .sort((a, b) => b.list.length - a.list.length);

  const places: Place[] = [];
  for (const c of cities) {
    const near = places.find((pl) => Math.hypot(pl.x - c.x, pl.y - c.y) < MERGE);
    if (near) {
      near.projects.push(...c.list);
      if (!near.label.includes(c.list[0].city)) near.label += ` · ${c.list[0].city}`;
      near.states.add(c.list[0].state);
    } else {
      places.push({ key: `${c.list[0].city}|${c.list[0].state}`, label: c.list[0].city, state: c.list[0].state, states: new Set([c.list[0].state]), x: c.x, y: c.y, projects: [...c.list], completed: 0, ongoing: 0 });
    }
  }
  for (const pl of places) {
    pl.completed = pl.projects.filter((p) => p.status === "completed").length;
    pl.ongoing = pl.projects.length - pl.completed;
    pl.projects.sort((a, b) => Number(!!b.cover) - Number(!!a.cover) || a.name.localeCompare(b.name));
  }
  return places;
}

/** Head office, Raipur: the points spread out from here. */
const HOME = projectLatLng(21.25, 81.63);

/**
 * The map forms as it scrolls up the screen: the outline of India draws
 * itself, the state lines follow, then the project points appear outward from
 * Raipur. It starts once a good part of the map is in view and is whole when the map
 * sits under the header (or centred, on a phone). Tied to scroll
 * position, so a fast scroll cannot skip it, and it runs back on the way up.
 * Without JavaScript or under reduced motion the finished map is shown.
 */
function useForming(map: React.RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = map.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const outline = el.querySelector<SVGPathElement>(".explorer__outline")!;
    const states = el.querySelector<SVGPathElement>(".explorer__states")!;
    const pts = Array.from(el.querySelectorAll<HTMLElement>(".explorer__pts li"));
    const dist = pts.map((li) => Number(li.dataset.far));
    const far = Math.max(...dist, 1);
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const stop = scrubWall({
      root: el,
      measure: () => {
        const vh = window.innerHeight;
        const head = document.querySelector<HTMLElement>(".header")?.getBoundingClientRect().bottom || 92;
        const top = pageTop(el);
        return { start: top - vh * 0.62, end: top - Math.max(head + 24, (vh - el.offsetHeight) / 2) };
      },
      draw: (p) => {
        outline.style.strokeDashoffset = String(1 - clamp01(p / 0.62));
        outline.style.fillOpacity = String(clamp01((p - 0.45) / 0.25));
        states.style.strokeDashoffset = String(1 - clamp01((p - 0.3) / 0.4));
        pts.forEach((li, i) => {
          li.style.transform = `scale(${ease(clamp01((p - 0.5 - (dist[i] / far) * 0.36) / 0.14)).toFixed(3)})`;
        });
      },
    });
    el.classList.add("is-live");
    return () => {
      stop();
      el.classList.remove("is-live");
      for (const n of [outline, states]) n.removeAttribute("style");
      for (const li of pts) li.style.transform = "";
    };
  }, [map]);
}

export function PresenceExplorer({ projects, initial }: { projects: PresenceProject[]; initial?: string }) {
  const places = useMemo(() => groupPlaces(projects), [projects]);
  const [active, setActive] = useState<string>(() => places.find((p) => p.projects.some((q) => q.slug === initial))?.key ?? places[0]?.key);
  const [hover, setHover] = useState<string | null>(null);
  const map = useRef<HTMLDivElement>(null);
  useForming(map);
  const sel = places.find((p) => p.key === active);
  const states = new Set(projects.map((p) => p.state)).size;

  return (
    <div className="explorer">
      <div ref={map} className="explorer__map">
        <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
          <path className="explorer__states" d={STATE_LINES} pathLength={1} />
          <path className="explorer__outline" d={INDIA_OUTLINE} pathLength={1} />
        </svg>
        <ul className="explorer__pts" aria-label="Project locations">
          {places.map((pl) => {
            const n = pl.projects.length;
            const size = 12 + Math.min(n, 10) * 2.2;
            const on = pl.key === active;
            return (
              <li key={pl.key} data-far={Math.round(Math.hypot(pl.x - HOME.x, pl.y - HOME.y))} style={{ left: `${(pl.x / MAP.width) * 100}%`, top: `${(pl.y / MAP.height) * 100}%` }}>
                <button
                  type="button"
                  className={`pt ${pl.completed ? "pt--done" : "pt--open"}`}
                  aria-pressed={on}
                  aria-label={`${pl.label}, ${Array.from(pl.states).join(" and ")}: ${n} project${n > 1 ? "s" : ""}`}
                  style={{ ["--s" as string]: size }}
                  onClick={() => setActive(pl.key)}
                  onMouseEnter={() => setHover(pl.key)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(pl.key)}
                  onBlur={() => setHover(null)}
                />
                {(hover === pl.key || on) && (
                  <span className="pt__tag" aria-hidden="true">
                    {pl.label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="explorer__panel" aria-live="polite">
        <p className="explorer__sum">
          {places.length} locations · {states} states · {projects.length} projects
        </p>
        {sel && (
          <div key={sel.key} className="explorer__sel">
            <h3 className="h3">{sel.label}</h3>
            <p className="explorer__meta">
              {Array.from(sel.states).join(" · ")} · {sel.completed} completed{sel.ongoing ? ` · ${sel.ongoing} ongoing` : ""}
            </p>
            <ul className="explorer__list">
              {sel.projects.map((p) => (
                <li key={p.slug}>
                  <Link href={`/projects/${p.slug}/`} className="explorer__item">
                    {p.cover ? <img src={p.cover} alt="" loading="lazy" /> : <span className="explorer__noimg" />}
                    <span>
                      <span className="explorer__name">{p.name}</span>
                      <span className="explorer__sub">
                        {p.sector} · {p.status === "completed" ? "Completed" : "Ongoing"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
