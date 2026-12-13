"use client";

import { useSearchParams } from "next/navigation";

import { useEffect, useMemo, useState } from "react";
import { PROJECTS, SECTOR_LABEL, STATES } from "@/content/projects";
import type { Project, Sector } from "@/content/types";
import { ProjectCard } from "./ProjectCard";

type StatusFilter = "all" | "featured" | "completed" | "ongoing";

/**
 * Searchable, filterable project directory. Filters mirror into the URL
 * (?q=&sector=&state=&status=) so any view can be linked.
 */
export function ProjectDirectory() {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState<"" | Sector>("");
  const [state, setState] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  // follow the URL, so nav links such as ?status=ongoing work from any page
  const params = useSearchParams();
  const key = params.toString();
  useEffect(() => {
    const u = new URLSearchParams(key);
    setQ(u.get("q") ?? "");
    setSector((u.get("sector") as Sector) ?? "");
    setState(u.get("state") ?? "");
    setStatus((u.get("status") as StatusFilter) ?? "all");
  }, [key]);

  useEffect(() => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (sector) u.set("sector", sector);
    if (state) u.set("state", state);
    if (status !== "all") u.set("status", status);
    const s = u.toString();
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
      {list.length ? (
        <div className="results">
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
