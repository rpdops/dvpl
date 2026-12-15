"use client";

import { useSearchParams } from "next/navigation";

import { useEffect, useMemo, useRef, useState } from "react";
import { PROJECTS, SECTOR_LABEL, STATES } from "@/content/projects";
import type { Project, Sector } from "@/content/types";
import { CompletedWall } from "./CompletedWall";
import { FlightWall } from "./FlightWall";
import { ProjectCard } from "./ProjectCard";

type StatusFilter = "all" | "featured" | "completed" | "ongoing";

/**
 * Searchable, filterable project directory. Filters mirror into the URL
 * (?q=&sector=&state=&status=) so any view can be linked. All and
 * ongoing projects are shown as one photo wall (FlightWall), completed ones
 * as another (CompletedWall), featured ones as cards.
 */
export function ProjectDirectory() {
  // start from the URL, so nav links such as ?status=ongoing open the right list
  const params = useSearchParams();
  const key = params.toString();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sector, setSector] = useState((params.get("sector") ?? "") as "" | Sector);
  const [state, setState] = useState(params.get("state") ?? "");
  const [status, setStatus] = useState((params.get("status") ?? "all") as StatusFilter);

  // the query string this component last read or wrote
  const synced = useRef(key);

  // a link on this page changed the URL: follow it. Our own writes, and ones
  // already overtaken by faster typing, are not followed back.
  useEffect(() => {
    if (key === synced.current || key !== new URLSearchParams(location.search).toString()) return;
    synced.current = key;
    const u = new URLSearchParams(key);
    setQ(u.get("q") ?? "");
    setSector((u.get("sector") as Sector) ?? "");
    setState(u.get("state") ?? "");
    setStatus((u.get("status") as StatusFilter) ?? "all");
  }, [key]);

  // a filter changed: write it to the URL
  useEffect(() => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (sector) u.set("sector", sector);
    if (state) u.set("state", state);
    if (status !== "all") u.set("status", status);
    const s = u.toString();
    if (s === synced.current) return;
    synced.current = s;
    history.replaceState(null, "", s ? `?${s}` : location.pathname);
  }, [q, sector, state, status]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return PROJECTS.filter((p: Project) => {
      if (status === "featured" && !(p.featured || p.landmark)) return false;
      if ((status === "completed" || status === "ongoing") && p.status !== status) return false;
      if (sector && p.sector !== sector) return false;
      if (state && p.state !== state) return false;
      if (needle) {
        const hay = `${p.name} ${p.shortName ?? ""} ${p.city} ${p.state} ${p.client ?? ""} ${SECTOR_LABEL[p.sector]}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    }).sort((a, b) => Number(!!b.cover) - Number(!!a.cover) || Number(!!b.landmark) - Number(!!a.landmark));
  }, [q, sector, state, status]);

  const reset = () => {
    setQ("");
    setSector("");
    setState("");
    setStatus("all");
  };

  return (
    <div>
      <div className="tabs" role="group" aria-label="Project status">
        {(["all", "featured", "completed", "ongoing"] as StatusFilter[]).map((s) => (
          <button key={s} aria-pressed={status === s} onClick={() => setStatus(s)}>
            {s === "all" ? "All" : s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>
      <div className="filters">
        <div className="field">
          <label htmlFor="pq">Search</label>
          <input id="pq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Project, client, city or state" />
        </div>
        <div className="field">
          <label htmlFor="ps">Sector</label>
          <select id="ps" value={sector} onChange={(e) => setSector(e.target.value as Sector | "")}>
            <option value="">All sectors</option>
            {Object.entries(SECTOR_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pst">State</label>
          <select id="pst" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">All states</option>
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ justifyContent: "flex-end" }}>
          <button className="btn" type="button" onClick={reset} style={{ width: "100%" }}>
            Reset filters
          </button>
        </div>
      </div>
      <p className="results-bar mono" aria-live="polite">
        <span>
          {list.length} of {PROJECTS.length} projects
        </span>
        <span>Sorted: photographed first</span>
      </p>
      {list.length && (status === "all" || status === "ongoing") ? (
        <FlightWall projects={list} showStatus={status === "all"} />
      ) : list.length && status === "completed" ? (
        <CompletedWall projects={list} />
      ) : list.length ? (
        <div className="results results--live">
          {list.map((p) => (
            <ProjectCard key={p.slug} project={p} />
          ))}
        </div>
      ) : (
        <p className="lead">
          No projects match these filters.{" "}
          <button className="link" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={reset}>
            Clear filters
          </button>
          .
        </p>
      )}
    </div>
  );
}
