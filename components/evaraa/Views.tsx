"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EVARAA, HOME_CODES, clock, fmt, getHome, isSold, toSqm, type HomeCode } from "./data";
import { FloorPlate, KitchenScene, LivingScene } from "./Visuals";
import { PlanSvg } from "./PlanSvg";

const Arrow = ({ back }: { back?: boolean }) => <span aria-hidden>{back ? "←" : "→"}</span>;

/* ── 4. the floor plate ─────────────────────────────────────────────── */

type FloorProps = {
  floor: number;
  home: HomeCode;
  stats: { sold: number; available: number };
  onBack: () => void;
  onHome: (h: HomeCode) => void;
  onInterior: (h: HomeCode) => void;
  onPlan: (h: HomeCode) => void;
};

export function FloorView({ floor, home, stats, onBack, onHome, onInterior, onPlan }: FloorProps) {
  const [hover, setHover] = useState<HomeCode | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const sel = getHome(home);

  return (
    <div className="ev-view ev-floor" role="region" aria-label={`Floor ${floor}`}>
      <div className="ev-floor__bg" aria-hidden style={{ backgroundImage: `url(${EVARAA.images.tower})` }} />
      <div className="ev-glass ev-floor__panel">
        <button ref={first} type="button" className="ev-back" onClick={onBack}>
          <Arrow back /> Back to the tower
        </button>
        <h2 className="ev-title">Floor {floor}</h2>
        <p className="ev-sub">Four homes. On every floor.</p>
        <p className="ev-status">
          {stats.sold} sold · {stats.available} available
        </p>
        <ul className="ev-units" aria-label="Homes on this floor">
          {HOME_CODES.map((c) => {
            const h = getHome(c);
            const sold = isSold(floor, c);
            return (
              <li key={c}>
                <button
                  type="button"
                  className="ev-units__row"
                  aria-pressed={home === c}
                  data-hover={hover === c ? "" : undefined}
                  data-sold={sold ? "" : undefined}
                  style={{ "--tint": h.tint } as CSSProperties}
                  onPointerEnter={() => setHover(c)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(c)}
                  onBlur={() => setHover(null)}
                  onClick={() => onHome(c)}
                >
                  <span className="ev-units__code">{c}</span>
                  <span className="ev-units__what">
                    {h.bhk}
                    <small>{h.side}</small>
                  </span>
                  <span className="ev-units__area">
                    {fmt(h.carpetSqft)}
                    <small>sq ft</small>
                  </span>
                  <span className="ev-units__state">{sold ? "Sold" : "Available"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="ev-actions">
          <button type="button" className="ev-btn ev-btn--solid" onClick={() => onInterior(home)}>
            Step inside Home {home} <Arrow />
          </button>
          <button type="button" className="ev-btn ev-btn--ghost" onClick={() => onPlan(home)}>
            Floor plan
          </button>
        </div>
        <p className="ev-small" aria-live="polite">
          Home {home}: {sel.bhk}, {sel.facing.toLowerCase()}-facing, {sel.view.toLowerCase()}.
        </p>
      </div>
      <div className="ev-floor__plate">
        <FloorPlate floor={floor} selected={home} hover={hover} onPick={onHome} onHover={setHover} />
        <span className="ev-tag ev-tag--br">Illustrative floor plate</span>
      </div>
    </div>
  );
}

/* ── 5. inside, with the evening slider ─────────────────────────────── */

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
};
/** three keys: early, sunset, dusk */
const pick = (keys: [string, string, string], t: number) => (t < 0.5 ? mix(keys[0], keys[1], t * 2) : mix(keys[1], keys[2], (t - 0.5) * 2));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function lighting(t: number): CSSProperties {
  return {
    "--ev-sky-top": pick(["#6e9cd0", "#4b5c96", "#171d3a"], t),
    "--ev-sky-mid": pick(["#f2d4a4", "#e8946a", "#4a3c66"], t),
    "--ev-sky-low": pick(["#f7bd7f", "#de6a4c", "#93505a"], t),
    "--ev-tint": pick(["#ffe3bf", "#ffa66b", "#4c5596"], t),
    "--ev-tint-op": (0.12 + t * 0.34).toFixed(3),
    "--ev-sun-op": clamp01(1 - t * 1.25).toFixed(3),
    "--ev-sun-y": `${(t * 140).toFixed(1)}px`,
    "--ev-patch-op": (clamp01(1 - t * 1.6) * 0.5).toFixed(3),
    "--ev-lamp-op": clamp01((t - 0.3) / 0.6).toFixed(3),
    "--ev-city-op": clamp01((t - 0.45) / 0.5).toFixed(3),
  } as CSSProperties;
}

type InteriorProps = { floor: number; home: HomeCode; onBack: () => void; onFloor: () => void; onPlan: () => void };

export function InteriorView({ floor, home, onBack, onFloor, onPlan }: InteriorProps) {
  const h = getHome(home);
  const { start, end } = EVARAA.evening;
  const [min, setMin] = useState(start + 20);
  const [room, setRoom] = useState<"living" | "kitchen">("living");
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const t = (min - start) / (end - start);
  const rooms = [
    { id: "living", label: "Living room" },
    { id: "kitchen", label: "Kitchen & dining" },
  ] as const;

  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = room === "living" ? "kitchen" : "living";
    setRoom(next);
    document.getElementById(`ev-tab-${next}`)?.focus();
  };

  return (
    <div className="ev-view ev-interior" role="region" aria-label={`Inside Home ${home}, floor ${floor}`} style={lighting(t)}>
      <div className="ev-interior__scene" id="ev-room" role="tabpanel" aria-labelledby={`ev-tab-${room}`}>
        <div className="ev-pan" data-on={room === "living" ? "" : undefined}>
          <LivingScene />
        </div>
        <div className="ev-pan" data-on={room === "kitchen" ? "" : undefined}>
          <KitchenScene />
        </div>
        <div className="ev-interior__tint" aria-hidden />
        <div className="ev-interior__warm" aria-hidden />
        <div className="ev-interior__vignette" aria-hidden />
      </div>

      <div className="ev-tabs" role="tablist" aria-label="Rooms">
        {rooms.map((r) => (
          <button
            key={r.id}
            id={`ev-tab-${r.id}`}
            type="button"
            role="tab"
            aria-selected={room === r.id}
            aria-controls="ev-room"
            tabIndex={room === r.id ? 0 : -1}
            className="ev-tabs__t"
            onClick={() => setRoom(r.id)}
            onKeyDown={onTabKey}
          >
            {r.label}
          </button>
        ))}
      </div>
      <span className="ev-tag ev-tag--br">Illustrative interior</span>

      <div className="ev-glass ev-interior__card">
        <button ref={first} type="button" className="ev-back" onClick={onBack}>
          <Arrow back /> Back to the tower
        </button>
        <h2 className="ev-title">
          Floor {floor} — Home {home}
        </h2>
        <dl className="ev-specs">
          <div>
            <dt>Home</dt>
            <dd>{h.bhk}</dd>
          </div>
          <div>
            <dt>Facing</dt>
            <dd>{h.facing}</dd>
          </div>
          <div>
            <dt>View</dt>
            <dd>{h.view}</dd>
          </div>
        </dl>
        <div className="ev-evening">
          <label htmlFor="ev-time" className="ev-eyebrow">
            Your evening, before you buy
          </label>
          <output htmlFor="ev-time" className="ev-evening__time">
            {clock(min)}
          </output>
          <input
            id="ev-time"
            type="range"
            min={start}
            max={end}
            step={1}
            value={min}
            aria-valuetext={clock(min)}
            onChange={(e) => setMin(Number(e.target.value))}
            style={{ "--fill": `${(t * 100).toFixed(1)}%` } as CSSProperties}
          />
          <div className="ev-evening__ends" aria-hidden>
            <span>{clock(start)}</span>
            <span>{clock(end)}</span>
          </div>
        </div>
        <div className="ev-actions">
          <button type="button" className="ev-btn ev-btn--solid" onClick={onFloor}>
            The four homes on floor {floor} <Arrow />
          </button>
          <button type="button" className="ev-btn ev-btn--ghost" onClick={onPlan}>
            Floor plan
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 6. the plan ────────────────────────────────────────────────────── */

type UnitProps = { floor: number; home: HomeCode; onBack: () => void; onInterior: () => void; onBook: () => void };

export function UnitView({ floor, home, onBack, onInterior, onBook }: UnitProps) {
  const h = getHome(home);
  const svg = useRef<SVGSVGElement>(null);
  const [dl, setDl] = useState<"idle" | "busy" | "done">("idle");
  const first = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);
  const sold = isSold(floor, home);

  const download = () => {
    if (dl === "busy" || !svg.current) return;
    setDl("busy");
    const node = svg.current;
    timers.current.push(
      window.setTimeout(() => {
        const text = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(node)}`;
        const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `evaraa-floor-${floor}-home-${home.toLowerCase()}-plan.svg`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setDl("done");
        timers.current.push(window.setTimeout(() => setDl("idle"), 2400));
      }, 700),
    );
  };

  return (
    <div className="ev-view ev-unit" role="region" aria-label={`Home ${home}, floor ${floor}, plan`}>
      <div className="ev-unit__panel">
        <button ref={first} type="button" className="ev-back" onClick={onBack}>
          <Arrow back /> Back to floor {floor}
        </button>
        <p className="ev-eyebrow">
          Floor {floor} · {sold ? "Sold" : "Available"}
        </p>
        <h2 className="ev-title ev-title--xl">Home {home}</h2>
        <p className="ev-sub">
          {h.bhk} · {h.side} · {h.facing} facing
        </p>
        <div className="ev-area">
          <p className="ev-eyebrow">Carpet area</p>
          <p className="ev-area__big">
            {fmt(h.carpetSqft)} <span>sq ft</span>
          </p>
          <p className="ev-area__alt">{toSqm(h.carpetSqft)} sq m</p>
        </div>
        <div className="ev-area ev-area--sm">
          <p className="ev-eyebrow">Balcony</p>
          <p className="ev-area__mid">
            {fmt(h.balconySqft)} <span>sq ft</span> <span className="ev-area__alt">· {toSqm(h.balconySqft)} sq m</span>
          </p>
        </div>
        <p className="ev-body">{h.highlight}</p>
        <p className="ev-small">{h.price}</p>
        <div className="ev-actions">
          <button type="button" className="ev-btn ev-btn--solid" onClick={onBook}>
            Book a visit
          </button>
          <button type="button" className="ev-btn ev-btn--ghost" onClick={download} aria-busy={dl === "busy"}>
            {dl === "busy" ? "Preparing the plan…" : dl === "done" ? "Plan downloaded" : "Download the plan"}
          </button>
        </div>
        <button type="button" className="ev-link" onClick={onInterior}>
          Step inside Home {home} <Arrow />
        </button>
        <p className="ev-sr" role="status" aria-live="polite">
          {dl === "busy" ? "Preparing the plan" : dl === "done" ? "Plan downloaded" : ""}
        </p>
      </div>
      <div className="ev-unit__canvas">
        <PlanSvg ref={svg} home={h} floor={floor} />
        <span className="ev-tag ev-tag--dark">Illustrative plan</span>
      </div>
    </div>
  );
}
