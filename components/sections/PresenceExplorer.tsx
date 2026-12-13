"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { INDIA_OUTLINE, MAP, STATE_LINES, projectLatLng } from "@/content/indiaMap";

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

export function PresenceExplorer({ projects, initial }: { projects: PresenceProject[]; initial?: string }) {
  const places = useMemo(() => groupPlaces(projects), [projects]);
  const [active, setActive] = useState<string>(() => places.find((p) => p.projects.some((q) => q.slug === initial))?.key ?? places[0]?.key);
  const [hover, setHover] = useState<string | null>(null);
  const sel = places.find((p) => p.key === active);
  const states = new Set(projects.map((p) => p.state)).size;

  return (
    <div className="explorer">
      <div className="explorer__map" data-reveal="map">
        <svg viewBox={`0 0 ${MAP.width} ${MAP.height}`} aria-hidden="true">
          <path className="explorer__states" d={STATE_LINES} />
          <path className="explorer__outline" d={INDIA_OUTLINE} pathLength={1} />
        </svg>
        <ul className="explorer__pts" aria-label="Project locations">
          {places.map((pl, i) => {
            const n = pl.projects.length;
            const size = 12 + Math.min(n, 10) * 2.2;
            const on = pl.key === active;
            return (
              <li key={pl.key} style={{ left: `${(pl.x / MAP.width) * 100}%`, top: `${(pl.y / MAP.height) * 100}%`, ["--i" as string]: i }}>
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
