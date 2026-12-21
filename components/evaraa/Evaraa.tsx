"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookingModal } from "./BookingModal";
import { EVARAA, HOME_CODES, clock, floorStats, fmt, getHome, isSold, toSqm, type HomeCode } from "./data";
import type { EvaraaScene, View } from "./scene";

/* ════════════════════════════════════════════════════════════════════
   Evaraa: the tower in 3D. Hover a floor, open it, step into a home.
   State lives here and in the URL hash (#floor-19, #floor-19-home-a);
   scene.ts draws it.
   ════════════════════════════════════════════════════════════════════ */

const TOWER: View = { mode: "tower", floor: EVARAA.defaultFloor, home: null };
const FLOORS = Array.from({ length: EVARAA.floors }, (_, i) => EVARAA.floors - i);
const { start: EVE0, end: EVE1 } = EVARAA.evening;
const EVE_DEFAULT = EVE0 + (EVE1 - EVE0) * 0.55;

function toHash(v: View) {
  if (v.mode === "tower") return "";
  return `#floor-${v.floor}${v.home ? `-home-${v.home.toLowerCase()}` : ""}`;
}
function fromHash(h: string): View {
  const m = /^#floor-(\d{1,2})(?:-home-([abcd]))?$/i.exec(h);
  if (!m) return TOWER;
  const floor = Math.min(EVARAA.floors, Math.max(1, Number(m[1])));
  const home = (m[2]?.toUpperCase() as HomeCode | undefined) ?? null;
  return { mode: home ? "home" : "floor", floor, home };
}
const minSqft = Math.min(...EVARAA.homes.map((h) => h.carpetSqft));

export function Evaraa() {
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const engine = useRef<EvaraaScene | null>(null);

  const [view, setView] = useState<View>(TOWER);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [hoverFloor, setHoverFloor] = useState<number | null>(null);
  const [lastFloor, setLastFloor] = useState(EVARAA.defaultFloor);
  const [hoverHome, setHoverHome] = useState<HomeCode | null>(null);
  const [focusHome, setFocusHome] = useState<HomeCode>("A");
  const [evening, setEvening] = useState(EVE_DEFAULT);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [booking, setBooking] = useState(false);
  const [info, setInfo] = useState<"location" | "amenities" | null>(null);
  const [menu, setMenu] = useState(false);

  /* navigation: state, engine and history together */
  const go = useCallback((v: View, push = true) => {
    setView(v);
    engine.current?.setView(v);
    setHoverHome(null);
    engine.current?.setHoverHome(null);
    if (v.home) setFocusHome(v.home);
    if (v.mode !== "tower") setLastFloor(v.floor);
    const hash = toHash(v);
    if (push && hash !== location.hash) history.pushState(null, "", hash || location.pathname + location.search);
  }, []);

  const hoverF = useCallback((f: number | null) => {
    setHoverFloor(f);
    if (f !== null) setLastFloor(f);
    engine.current?.setHoverFloor(f);
  }, []);
  const hoverH = useCallback((h: HomeCode | null) => {
    setHoverHome(h);
    if (h) setFocusHome(h);
    engine.current?.setHoverHome(h);
  }, []);

  /* the 3D scene, loaded after first paint */
  useEffect(() => {
    let dead = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./scene")
      .then(({ EvaraaScene }) => {
        if (dead || !stage.current || !labels.current) return;
        try {
          const s = new EvaraaScene(
            stage.current,
            labels.current,
            {
              onHoverFloor: (f) => hoverF(f),
              onPickFloor: (f) => go({ mode: "floor", floor: f, home: null }),
              onHoverHome: (h) => hoverH(h),
              onPickHome: (h) => go({ mode: "home", floor: viewRef.current.floor, home: h }),
            },
            reduced,
          );
          engine.current = s;
          s.setEvening((evening - EVE0) / (EVE1 - EVE0));
          const first = fromHash(location.hash);
          if (first.mode !== "tower") go(first, false);
          requestAnimationFrame(() => setReady(true));
        } catch {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      dead = true;
      engine.current?.dispose();
      engine.current = null;
    };
    // the engine is made once; later state reaches it through refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* back / forward */
  useEffect(() => {
    const on = () => go(fromHash(location.hash), false);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, [go]);

  /* evening light */
  useEffect(() => {
    engine.current?.setEvening((evening - EVE0) / (EVE1 - EVE0));
  }, [evening]);

  /* page scroll belongs to the scene once a floor is open */
  useEffect(() => {
    const lock = view.mode !== "tower";
    document.documentElement.classList.toggle("ev-locked", lock);
    if (lock) window.scrollTo({ top: 0 });
    return () => document.documentElement.classList.remove("ev-locked");
  }, [view.mode]);

  /* Esc steps back a level */
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || booking) return;
      if (info || menu) {
        setInfo(null);
        setMenu(false);
        return;
      }
      const v = viewRef.current;
      if (v.mode === "home") go({ mode: "floor", floor: v.floor, home: null });
      else if (v.mode === "floor") go(TOWER);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go, booking, info, menu]);

  /* keep the tower clear of the panel: beside it on desktop, above it on phones */
  useEffect(() => {
    const p = panel.current;
    if (!p) return;
    const measure = () => {
      const wide = window.matchMedia("(min-width: 900px)").matches;
      const r = p.getBoundingClientRect();
      engine.current?.setInsets(wide ? r.right : 0, wide ? 0 : Math.min(r.height, window.innerHeight * 0.5));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(p);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ready]);

  const shownFloor = view.mode === "tower" ? (hoverFloor ?? lastFloor) : view.floor;
  const stats = floorStats(shownFloor);
  const railFloor = view.mode === "tower" ? hoverFloor : view.floor;
  const home = view.home ? getHome(view.home) : null;
  const pickHome = hoverHome ?? focusHome;
  const t = (evening - EVE0) / (EVE1 - EVE0);

  const nav = (
    <>
      <button type="button" onClick={() => (setMenu(false), setInfo(null), go(TOWER))} aria-current={view.mode === "tower" ? "page" : undefined}>
        The tower
      </button>
      <button type="button" onClick={() => (setMenu(false), setInfo(null), go({ mode: "floor", floor: lastFloor, home: null }))} aria-current={view.mode !== "tower" ? "page" : undefined}>
        Homes
      </button>
      <button type="button" onClick={() => (setMenu(false), setInfo("location"))} aria-pressed={info === "location"}>
        Location
      </button>
      <button type="button" onClick={() => (setMenu(false), setInfo("amenities"))} aria-pressed={info === "amenities"}>
        Amenities
      </button>
    </>
  );

  const slider = (compact: boolean) => (
    <div className={`ev3-eve${compact ? " ev3-eve--compact" : ""}`}>
      <div className="ev3-eve__head">
        <span className="ev-eyebrow">{compact ? "Light" : "Your evening, before you buy"}</span>
        <output htmlFor="ev3-eve" className="ev3-eve__time">
          {clock(evening)}
        </output>
      </div>
      <input
        id={compact ? "ev3-eve-c" : "ev3-eve"}
        type="range"
        min={EVE0}
        max={EVE1}
        step={1}
        value={Math.round(evening)}
        onChange={(e) => setEvening(Number(e.target.value))}
        style={{ ["--p" as string]: `${t * 100}%` }}
        aria-label="Time of evening"
        aria-valuetext={clock(evening)}
      />
      {!compact && (
        <div className="ev3-eve__ends">
          <span>{clock(EVE0)} · Golden hour</span>
          <span>Night</span>
        </div>
      )}
    </div>
  );

  return (
    <div className="ev-root ev3" data-mode={view.mode} data-ready={ready || failed ? "" : undefined}>
      {/* header */}
      <header className="ev3-head">
        <nav className="ev3-head__nav" aria-label="Evaraa">
          {nav}
        </nav>
        <button type="button" className="ev3-mark" onClick={() => go(TOWER)} aria-label="Evaraa, back to the tower">
          <span className="ev3-mark__word">{EVARAA.wordmark}</span>
          <span className="ev3-mark__by">{EVARAA.byline}</span>
        </button>
        <div className="ev3-head__end">
          <button type="button" className="ev3-pill" onClick={() => setBooking(true)}>
            Book a visit
          </button>
          <button type="button" className="ev3-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span />
            <span />
          </button>
        </div>
      </header>

      {/* the scene */}
      <div className="ev3-stage" ref={stage}>
        <div className="ev3-pins" ref={labels} />
        {failed && (
          <div className="ev3-fallback">
            <img src={EVARAA.images.tower} alt="Evaraa at dusk, illustrative render" />
            <p>This browser can&rsquo;t show the 3D tower. The floors and homes are listed in the panel.</p>
          </div>
        )}
        <div className="ev3-loading" aria-hidden={ready || failed}>
          <span className="ev-eyebrow">Evaraa</span>
          <span className="ev3-loading__bar" />
        </div>
      </div>

      {/* floor rail */}
      <div className="ev3-rail" role="group" aria-label="Floors" onPointerLeave={() => view.mode === "tower" && hoverF(null)}>
        {FLOORS.map((f) => (
          <button
            key={f}
            type="button"
            data-on={railFloor === f ? "" : undefined}
            data-full={floorStats(f).available === 0 ? "" : undefined}
            onPointerEnter={() => view.mode === "tower" && hoverF(f)}
            onFocus={() => view.mode === "tower" && hoverF(f)}
            onClick={() => go({ mode: "floor", floor: f, home: null })}
            aria-label={`Floor ${f}, ${floorStats(f).available} of 4 homes available`}
          >
            {String(f).padStart(2, "0")}
          </button>
        ))}
      </div>

      {/* side panel */}
      <aside className="ev3-panel ev-glass" ref={panel} aria-live="polite">
        {view.mode === "tower" && (
          <div className="ev3-pane" key="tower">
            <span className="ev-eyebrow">The tower · {EVARAA.floors} floors</span>
            <h1 className="ev3-h">Pick your floor</h1>
            <p className="ev3-sub">Hover or tap a floor to see its homes, then open it.</p>
            <div className="ev3-rule" />
            <div className="ev3-floor">
              <span className="ev3-floor__k">Floor</span>
              <span className="ev3-floor__n" key={shownFloor}>
                {shownFloor}
              </span>
            </div>
            <p className="ev3-avail">
              {stats.available} of {stats.total} homes available
            </p>
            <ul className="ev3-mini">
              {HOME_CODES.map((c) => {
                const h = getHome(c);
                const sold = isSold(shownFloor, c);
                return (
                  <li key={c} data-sold={sold ? "" : undefined}>
                    <i style={{ background: h.tint }} />
                    <b>{c}</b>
                    <span>{h.bhk}</span>
                    <span>{fmt(h.carpetSqft)} sq ft</span>
                    <em>{sold ? "Sold" : "Open"}</em>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="ev-btn ev-btn--solid ev-btn--wide" onClick={() => go({ mode: "floor", floor: shownFloor, home: null })}>
              Open floor {shownFloor} <span aria-hidden>→</span>
            </button>
            <p className="ev3-hint">3 &amp; 4 BHK from {fmt(minSqft)} sq ft · drag to turn the tower</p>
          </div>
        )}

        {view.mode === "floor" && (
          <div className="ev3-pane" key={`floor-${view.floor}`}>
            <button type="button" className="ev-back" onClick={() => go(TOWER)}>
              <span aria-hidden>←</span> Back to the tower
            </button>
            <span className="ev-eyebrow ev3-gap">Floor {view.floor}</span>
            <h2 className="ev3-h">Four homes. On every floor.</h2>
            <p className="ev3-status">
              {stats.sold} sold · {stats.available} available
            </p>
            <ul className="ev3-units">
              {HOME_CODES.map((c) => {
                const h = getHome(c);
                const sold = isSold(view.floor, c);
                return (
                  <li key={c}>
                    <button
                      type="button"
                      data-hot={pickHome === c ? "" : undefined}
                      data-sold={sold ? "" : undefined}
                      onPointerEnter={() => hoverH(c)}
                      onPointerLeave={() => hoverH(null)}
                      onFocus={() => hoverH(c)}
                      onBlur={() => hoverH(null)}
                      onClick={() => go({ mode: "home", floor: view.floor, home: c })}
                    >
                      <i style={{ background: h.tint }} />
                      <b>Home {c}</b>
                      <span>
                        {h.bhk} · {h.side}
                      </span>
                      <span className="ev3-units__a">{fmt(h.carpetSqft)} sq ft</span>
                      <em>{sold ? "Sold" : "Available"}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="ev-btn ev-btn--solid ev-btn--wide" onClick={() => go({ mode: "home", floor: view.floor, home: pickHome })}>
              Step inside Home {pickHome} <span aria-hidden>→</span>
            </button>
            <p className="ev3-hint">Click a home on the plate · scroll to zoom</p>
          </div>
        )}

        {view.mode === "home" && home && (
          <div className="ev3-pane" key={`home-${view.floor}-${home.code}`}>
            <button type="button" className="ev-back" onClick={() => go({ mode: "floor", floor: view.floor, home: null })}>
              <span aria-hidden>←</span> Back to floor {view.floor}
            </button>
            <span className="ev-eyebrow ev3-gap">
              Floor {view.floor} · {isSold(view.floor, home.code) ? "Sold" : "Available"}
            </span>
            <h2 className="ev3-h">Home {home.code}</h2>
            <p className="ev3-sub">
              {home.bhk} · {home.side} · faces {home.facing} · {home.view}
            </p>
            <dl className="ev3-area">
              <div>
                <dt>Carpet area</dt>
                <dd>
                  {fmt(home.carpetSqft)} <small>sq ft</small>
                </dd>
                <dd className="ev3-area__m">{fmt(toSqm(home.carpetSqft))} sq m</dd>
              </div>
              <div>
                <dt>Balconies</dt>
                <dd>
                  {fmt(home.balconySqft)} <small>sq ft</small>
                </dd>
                <dd className="ev3-area__m">{fmt(toSqm(home.balconySqft))} sq m</dd>
              </div>
            </dl>
            {slider(false)}
            <p className="ev3-note">{home.highlight}</p>
            <div className="ev-actions">
              <button type="button" className="ev-btn ev-btn--solid" onClick={() => setBooking(true)}>
                Book a visit
              </button>
              <button type="button" className="ev-btn ev-btn--ghost" onClick={() => go({ mode: "floor", floor: view.floor, home: null })}>
                The four homes on floor {view.floor} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {view.mode !== "home" && <div className="ev3-dock ev-glass">{slider(true)}</div>}

      <p className="ev3-foot">
        Illustrative 3D model, not to scale · RERA {EVARAA.rera}
      </p>

      {/* location / amenities */}
      <aside className="ev3-info ev-glass" data-open={info ? "" : undefined} inert={!info} aria-label={info ?? undefined}>
        <button type="button" className="ev3-info__x" onClick={() => setInfo(null)} aria-label="Close">
          ×
        </button>
        {info === "location" && (
          <>
            <span className="ev-eyebrow">Location</span>
            <h2 className="ev3-h ev3-h--sm">{EVARAA.address}</h2>
            <p className="ev3-sub">{EVARAA.location.caption}</p>
            <ul className="ev3-list">
              {EVARAA.location.lines.map(([k, v]) => (
                <li key={k}>
                  <span>{k}</span>
                  <em>{v}</em>
                </li>
              ))}
            </ul>
          </>
        )}
        {info === "amenities" && (
          <>
            <span className="ev-eyebrow">Amenities</span>
            <h2 className="ev3-h ev3-h--sm">Life at the foot of the tower</h2>
            <img className="ev3-info__img" src={EVARAA.images.plaza} alt="Evaraa amenities, illustrative render" />
            <ul className="ev3-list">
              {EVARAA.amenities.map((a) => (
                <li key={a}>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>

      {/* menu */}
      <div className="ev3-menu" data-open={menu ? "" : undefined} inert={!menu}>
        <nav aria-label="Evaraa menu">{nav}</nav>
        <Link href="/realty/" className="ev-link">
          ← DVPL Realty
        </Link>
      </div>

      <BookingModal open={booking} onClose={() => setBooking(false)} floor={view.mode === "tower" ? shownFloor : view.floor} home={view.home} />
    </div>
  );
}
