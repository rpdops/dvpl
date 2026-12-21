"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EVARAA, HOME_CODES, floorStats, isSold, type HomeCode } from "./data";
import { Hero } from "./Hero";
import { TowerElevation } from "./Visuals";
import { FloorView, InteriorView, UnitView } from "./Views";
import { BookingModal } from "./BookingModal";

export type View = "tower" | "floor" | "interior" | "unit";
export type EvState = { view: View; floor: number; home: HomeCode };

const HASH = /^#floor-(\d{1,2})(?:-home-([a-d]))?(-plan)?$/i;

/** #floor-19 · #floor-19-home-a · #floor-19-home-a-plan */
function parse(hash: string, fallback: EvState): EvState {
  const m = HASH.exec(hash);
  if (!m) return { ...fallback, view: "tower" };
  const floor = Math.min(EVARAA.floors, Math.max(1, Number(m[1])));
  const home = (m[2]?.toUpperCase() as HomeCode | undefined) ?? fallback.home;
  const view: View = !m[2] ? "floor" : m[3] ? "unit" : "interior";
  return { view, floor, home };
}
function toHash(s: EvState) {
  if (s.view === "tower") return "";
  const base = `#floor-${s.floor}`;
  if (s.view === "floor") return base;
  return `${base}-home-${s.home.toLowerCase()}${s.view === "unit" ? "-plan" : ""}`;
}

const NAV = [
  { id: "tower", label: "The tower" },
  { id: "homes", label: "Homes" },
  { id: "location", label: "Location" },
  { id: "amenities", label: "Amenities" },
] as const;

export function Evaraa() {
  const [s, setS] = useState<EvState>({ view: "tower", floor: EVARAA.defaultFloor, home: "A" });
  const [hoverFloor, setHoverFloor] = useState<number | null>(null);
  const [booking, setBooking] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [wide, setWide] = useState(true);
  const stateRef = useRef(s);
  stateRef.current = s;
  // the last open view stays drawn while the overlay fades out
  const last = useRef(s);
  if (s.view !== "tower") last.current = s;
  const v = last.current;

  // hash ↔ state: deep links, back and forward
  useEffect(() => {
    const sync = () => setS((prev) => parse(location.hash, prev));
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const go = useCallback((next: Partial<EvState>) => {
    const n = { ...stateRef.current, ...next };
    const h = toHash(n);
    if (h !== location.hash && !(h === "" && !location.hash)) {
      history.pushState(history.state, "", h || location.pathname + location.search);
    }
    setS(n);
  }, []);

  // an open view holds the page still behind it
  const open = s.view !== "tower";
  useEffect(() => {
    const root = document.documentElement;
    if (open) root.classList.add("ev-locked");
    else root.classList.remove("ev-locked");
    return () => root.classList.remove("ev-locked");
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-aspect-ratio: 6/5)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape steps back out of the views (the modal handles its own)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || booking) return;
      if (drawer) return setDrawer(false);
      const v = stateRef.current.view;
      if (v === "unit" || v === "interior") go({ view: "floor" });
      else if (v === "floor") go({ view: "tower" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [booking, drawer, go]);

  const toSection = (id: string) => {
    setDrawer(false);
    if (stateRef.current.view !== "tower") go({ view: "tower" });
    // after the view has closed and the page can scroll again
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (!el) return;
        // the floor picker sits flush under the notice bar; other sections clear the header too
        const notice = document.querySelector<HTMLElement>(".notice")?.offsetHeight ?? 0;
        const head = document.querySelector<HTMLElement>(".ev-head")?.offsetHeight ?? 0;
        const off = id === "tower" || id === "homes" ? notice : notice + head;
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: id === "tower" ? 0 : el.getBoundingClientRect().top + window.scrollY - off, behavior: calm ? "auto" : "smooth" });
      }),
    );
  };

  const closeBooking = useCallback(() => setBooking(false), []);
  const openBooking = useCallback(() => {
    setDrawer(false);
    setBooking(true);
  }, []);

  const shownFloor = hoverFloor ?? s.floor;
  const shownStats = floorStats(shownFloor);

  return (
    <div className="ev-root" data-view={s.view}>
      <header className="ev-head" data-solid={scrolled || open || drawer ? "" : undefined}>
        <nav className="ev-head__nav" aria-label="Evaraa">
          {NAV.map((n) => (
            <button key={n.id} type="button" className="ev-head__link" onClick={() => toSection(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
        <button type="button" className="ev-head__brand" onClick={() => toSection("tower")} aria-label="Evaraa by DVPL, back to the top">
          <span className="ev-head__mark">{EVARAA.wordmark}</span>
          <span className="ev-head__by">{EVARAA.byline}</span>
        </button>
        <div className="ev-head__end">
          <button type="button" className="ev-btn ev-btn--ghost ev-head__book" onClick={openBooking}>
            Book a visit
          </button>
          <button type="button" className="ev-burger" aria-expanded={drawer} aria-controls="ev-drawer" aria-label={drawer ? "Close menu" : "Open menu"} onClick={() => setDrawer((d) => !d)}>
            <i />
            <i />
          </button>
        </div>
      </header>

      <div id="ev-drawer" className="ev-drawer" data-open={drawer ? "" : undefined} hidden={!drawer}>
        <ul>
          {NAV.map((n, i) => (
            <li key={n.id} style={{ transitionDelay: `${60 + i * 40}ms` }}>
              <button type="button" onClick={() => toSection(n.id)}>
                <span className="ev-drawer__n">0{i + 1}</span>
                {n.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="ev-drawer__foot">
          <button type="button" className="ev-btn ev-btn--solid" onClick={openBooking}>
            Book a visit
          </button>
          <Link href="/realty/" className="ev-drawer__back">
            DVPL Realty
          </Link>
          <Link href="/" className="ev-drawer__back">
            Dee Vee Projects Limited
          </Link>
        </div>
      </div>

      <Hero />

      {/* Pick your floor */}
      <section id="homes" className="ev-pick" aria-labelledby="ev-pick-t">
        <div className="ev-pick__stage">
          <TowerElevation floors={EVARAA.floors} active={s.floor} hover={hoverFloor} onPick={(f) => go({ floor: f, view: "tower" })} onHover={setHoverFloor} fit={wide ? "meet" : "slice"} />
          <span className="ev-tag ev-tag--br">Illustrative</span>

          <div className="ev-glass ev-pick__panel">
            <h2 id="ev-pick-t" className="ev-title">
              Pick your floor
            </h2>
            <p className="ev-sub">Choose a floor to see its homes</p>
            <div className="ev-pick__floor" aria-live="polite">
              <span className="ev-eyebrow">Floor</span>
              <span className="ev-pick__num">{String(shownFloor).padStart(2, "0")}</span>
            </div>
            <p className="ev-pick__avail">
              {shownStats.available} of {shownStats.total} homes available
            </p>
            <ul className="ev-pick__dots" aria-hidden>
              {HOME_CODES.map((c) => (
                <li key={c} data-sold={isSold(shownFloor, c) ? "" : undefined}>
                  {c}
                </li>
              ))}
            </ul>
            <button type="button" className="ev-btn ev-btn--solid" onClick={() => go({ view: "floor" })}>
              Open floor {s.floor} <span aria-hidden>→</span>
            </button>
          </div>

          <div className="ev-rail" role="group" aria-label="Floors">
            {Array.from({ length: EVARAA.floors }, (_, i) => EVARAA.floors - i).map((f) => (
              <button
                key={f}
                type="button"
                className="ev-rail__f"
                aria-pressed={s.floor === f}
                aria-label={`Floor ${f}, ${floorStats(f).available} of 4 available`}
                data-hover={hoverFloor === f ? "" : undefined}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoverFloor(f)}
                onPointerLeave={() => setHoverFloor(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHoverFloor(f)}
                onBlur={() => setHoverFloor(null)}
                onClick={() => go({ floor: f, view: "tower" })}
                onDoubleClick={() => go({ floor: f, view: "floor" })}
              >
                {String(f).padStart(2, "0")}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Location */}
      <section id="location" className="ev-sec" aria-labelledby="ev-loc-t">
        <div className="ev-sec__grid">
          <div>
            <p className="ev-eyebrow">Location</p>
            <h2 id="ev-loc-t" className="ev-display">
              Naya Raipur,
              <br />
              <em>quietly connected.</em>
            </h2>
            <p className="ev-body">{EVARAA.location.caption}. Wide boulevards, a planned city&rsquo;s green belts, and the old city within an easy drive.</p>
            <p className="ev-small">{EVARAA.address}</p>
          </div>
          <dl className="ev-times">
            {EVARAA.location.lines.map(([place, time]) => (
              <div key={place}>
                <dt>{place}</dt>
                <dd>{time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Amenities */}
      <section id="amenities" className="ev-sec ev-sec--photo" aria-labelledby="ev-am-t">
        <figure className="ev-am__fig">
          <img src={EVARAA.images.plaza} alt="Evaraa's arrival plaza with a clock tower between the residential towers, illustrative render" loading="lazy" />
          <figcaption>
            <span className="ev-tag">Illustrative render</span>
          </figcaption>
        </figure>
        <div className="ev-sec__grid">
          <div>
            <p className="ev-eyebrow">Amenities</p>
            <h2 id="ev-am-t" className="ev-display">
              Evenings,
              <br />
              <em>taken slowly.</em>
            </h2>
          </div>
          <ul className="ev-am__list">
            {EVARAA.amenities.map((a, i) => (
              <li key={a}>
                <span className="ev-am__n">{String(i + 1).padStart(2, "0")}</span>
                {a}
              </li>
            ))}
          </ul>
        </div>
        <div className="ev-sec__foot">
          <p className="ev-small">
            {EVARAA.developer} · RERA reg. no. {EVARAA.rera}. {EVARAA.note}
          </p>
          <button type="button" className="ev-btn ev-btn--solid" onClick={openBooking}>
            Book a visit
          </button>
        </div>
      </section>

      {/* the views */}
      <div className="ev-overlay" data-open={open ? "" : undefined} aria-hidden={!open} inert={!open}>
        {v.view === "floor" && (
          <FloorView key={`f${v.floor}`} floor={v.floor} home={v.home} stats={floorStats(v.floor)} onBack={() => toSection("homes")} onHome={(h) => go({ home: h })} onInterior={(h) => go({ home: h, view: "interior" })} onPlan={(h) => go({ home: h, view: "unit" })} />
        )}
        {v.view === "interior" && <InteriorView key={`i${v.floor}${v.home}`} floor={v.floor} home={v.home} onBack={() => toSection("homes")} onFloor={() => go({ view: "floor" })} onPlan={() => go({ view: "unit" })} />}
        {v.view === "unit" && <UnitView key={`u${v.floor}${v.home}`} floor={v.floor} home={v.home} onBack={() => go({ view: "floor" })} onInterior={() => go({ view: "interior" })} onBook={openBooking} />}
      </div>

      <BookingModal open={booking} onClose={closeBooking} floor={s.floor} home={s.view === "tower" ? null : s.home} />
    </div>
  );
}
