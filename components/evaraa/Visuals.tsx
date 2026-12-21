/* Drawn scenes for the Evaraa page: sky, construction at dusk, the tower
   elevation, the floor plate and two interiors. All illustrative. */

import type { CSSProperties } from "react";
import { HOME_CODES, getHome, isSold, type HomeCode } from "./data";

/** deterministic 0..1 noise */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ── (a) above the clouds at dawn ───────────────────────────────────── */

function CloudBank({ y, seed, scale, fill }: { y: number; seed: number; scale: number; fill: string }) {
  const puffs = Array.from({ length: 22 }, (_, i) => ({
    cx: (i / 21) * 1800 - 100 + rnd(seed + i) * 80,
    cy: y + rnd(seed + i * 3) * 40 - 20,
    r: (60 + rnd(seed + i * 7) * 90) * scale,
  }));
  return (
    <g fill={fill}>
      {puffs.map((p, i) => (
        <circle key={i} cx={p.cx} cy={p.cy} r={p.r} />
      ))}
      <rect x="-200" y={y + 30} width="2200" height="600" />
    </g>
  );
}

export function SkyScene() {
  return (
    <svg className="ev-fill" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="ev-dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2a4a" />
          <stop offset="0.38" stopColor="#5d6688" />
          <stop offset="0.62" stopColor="#d79a86" />
          <stop offset="0.78" stopColor="#f3c58f" />
          <stop offset="1" stopColor="#fbe3b8" />
        </linearGradient>
        <radialGradient id="ev-sun" cx="0.5" cy="0.74" r="0.4">
          <stop offset="0" stopColor="#fff4d6" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#ffd9a0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <filter id="ev-soft" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="ev-softer" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
        <filter id="ev-crisp" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect width="1600" height="900" fill="url(#ev-dawn)" />
      <rect width="1600" height="900" fill="url(#ev-sun)" />
      <linearGradient id="ev-cloud-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f9d2b4" />
        <stop offset="1" stopColor="#c98f86" />
      </linearGradient>
      <linearGradient id="ev-cloud-mid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1de" />
        <stop offset="0.5" stopColor="#f2c7a6" />
        <stop offset="1" stopColor="#c99088" />
      </linearGradient>
      <linearGradient id="ev-cloud-near" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff8ee" />
        <stop offset="0.45" stopColor="#f6d6bb" />
        <stop offset="1" stopColor="#b98583" />
      </linearGradient>
      <g className="ev-drift ev-drift--slow" filter="url(#ev-softer)" opacity="0.75">
        <CloudBank y={640} seed={3} scale={1.1} fill="url(#ev-cloud-far)" />
      </g>
      <g className="ev-drift" filter="url(#ev-soft)">
        <CloudBank y={740} seed={11} scale={1} fill="url(#ev-cloud-mid)" />
      </g>
      <g className="ev-drift ev-drift--fast" filter="url(#ev-crisp)">
        <CloudBank y={850} seed={29} scale={1.25} fill="url(#ev-cloud-near)" />
      </g>
      {/* high wisps */}
      <g filter="url(#ev-softer)" opacity="0.35" fill="#f9d8c0">
        <ellipse cx="300" cy="230" rx="360" ry="18" />
        <ellipse cx="1220" cy="170" rx="420" ry="14" />
        <ellipse cx="900" cy="320" rx="300" ry="10" />
      </g>
    </svg>
  );
}

/* ── (c) the site at dusk, under construction ───────────────────────── */

export function ConstructionScene() {
  const built = 13;
  const fy = (n: number) => 800 - n * 26;
  return (
    <svg className="ev-fill" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="ev-dusk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141b33" />
          <stop offset="0.5" stopColor="#3a3d63" />
          <stop offset="0.8" stopColor="#b9707a" />
          <stop offset="1" stopColor="#f0a873" />
        </linearGradient>
        <radialGradient id="ev-worklight" r="0.5">
          <stop offset="0" stopColor="#ffd8a0" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd8a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#ev-dusk)" />
      {/* distant city */}
      <g fill="#2a2c48">
        {Array.from({ length: 34 }, (_, i) => {
          const w = 30 + rnd(i) * 50;
          const h = 30 + rnd(i + 50) * 110;
          return <rect key={i} x={i * 48 - 10} y={800 - h} width={w} height={h} />;
        })}
      </g>
      <g fill="#ffcf8a" opacity="0.5">
        {Array.from({ length: 70 }, (_, i) => (
          <rect key={i} x={rnd(i * 3) * 1600} y={700 + rnd(i * 5) * 95} width="3" height="3" />
        ))}
      </g>
      <g transform="translate(260 0)">
      {/* the structure: slabs, columns */}
      <g transform="translate(560 0)">
        {Array.from({ length: built }, (_, n) => (
          <g key={n}>
            <rect x="0" y={fy(n + 1)} width="300" height="5" fill="#8d8fa6" />
            {[0, 60, 120, 180, 240, 295].map((cx) => (
              <rect key={cx} x={cx} y={fy(n + 1)} width="5" height="26" fill="#5c5e78" />
            ))}
            {n < built - 3 && <rect x="6" y={fy(n + 1) + 5} width="288" height="21" fill="#2b2d45" />}
            {n < built - 3 &&
              Array.from({ length: 8 }, (_, k) =>
                rnd(n * 9 + k) > 0.72 ? <rect key={k} x={12 + k * 35} y={fy(n + 1) + 9} width="22" height="13" fill="#ffc777" opacity="0.8" /> : null,
              )}
          </g>
        ))}
        {/* scaffold on the top floors */}
        <g stroke="#a7a9c0" strokeWidth="1.2" opacity="0.8">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={-14 + i * 27} y1={fy(built) - 30} x2={-14 + i * 27} y2={fy(built - 4)} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <line key={`h${i}`} x1="-14" y1={fy(built) - 30 + i * 26} x2="314" y2={fy(built) - 30 + i * 26} />
          ))}
        </g>
        {/* core rising above */}
        <rect x="120" y={fy(built) - 90} width="60" height="90" fill="#4a4c66" />
      </g>
      {/* tower crane */}
      <g stroke="#e8b07a" strokeWidth="2" fill="none">
        <path d="M920 800 V170 M936 800 V170" />
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1="920" y1={800 - i * 26} x2="936" y2={787 - i * 26} />
        ))}
        <path d="M640 170 H1180 M640 182 H1180" />
        {Array.from({ length: 20 }, (_, i) => (
          <line key={`j${i}`} x1={640 + i * 27} y1="182" x2={653 + i * 27} y2="170" />
        ))}
        <path d="M928 110 L700 170 M928 110 L1120 170 M928 110 V170" />
        <line x1="760" y1="182" x2="760" y2="380" strokeWidth="1" />
      </g>
      <rect x="1140" y="160" width="40" height="34" fill="#4a4c66" />
      <circle cx="928" cy="108" r="4" fill="#ff5b4a" className="ev-blink" />
      <rect x="748" y="380" width="24" height="14" fill="#c99a62" />
      {/* work lights */}
      <circle cx="610" cy={fy(built) - 20} r="90" fill="url(#ev-worklight)" />
      <circle cx="820" cy={fy(built) - 20} r="90" fill="url(#ev-worklight)" />
      </g>
      {/* ground, hoarding */}
      <rect y="800" width="1600" height="100" fill="#151626" />
      <rect x="680" y="772" width="620" height="28" fill="#23253a" />
      <text x="990" y="792" textAnchor="middle" fill="#cfa76f" fontSize="13" letterSpacing="6" fontFamily="var(--ev-serif)">
        EVARAA · BY DVPL
      </text>
    </svg>
  );
}

/* ── the tower elevation, 20 floor bands ────────────────────────────── */

export const ELEV = { top: 230, base: 840, x0: 560, x1: 760 };

type ElevProps = {
  floors: number;
  active: number;
  hover: number | null;
  onPick: (f: number) => void;
  onHover: (f: number | null) => void;
  /** wide screens fit the whole tower in height; tall ones fill and crop the sides */
  fit: "meet" | "slice";
};

export function TowerElevation({ floors, active, hover, onPick, onHover, fit }: ElevProps) {
  const h = (ELEV.base - ELEV.top) / floors;
  const y = (n: number) => ELEV.base - n * h; // top of floor n's band is y(n)
  const { x0, x1 } = ELEV;
  const w = x1 - x0;
  return (
    <svg className="ev-fill ev-elev" viewBox="0 0 1200 1000" preserveAspectRatio={`xMidYMax ${fit}`} overflow="visible" aria-hidden onPointerLeave={() => onHover(null)}>
      <defs>
        <linearGradient id="ev-twilight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1428" />
          <stop offset="0.55" stopColor="#2b3557" />
          <stop offset="0.85" stopColor="#7a6177" />
          <stop offset="1" stopColor="#c98a6e" />
        </linearGradient>
        <linearGradient id="ev-facade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b4058" />
          <stop offset="0.5" stopColor="#555b75" />
          <stop offset="1" stopColor="#2c3046" />
        </linearGradient>
        <filter id="ev-glow" x="-40%" y="-200%" width="180%" height="500%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <radialGradient id="ev-lobby" r="0.5">
          <stop offset="0" stopColor="#ffd59a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd59a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-1600" width="4400" height="1000" fill="url(#ev-twilight)" />
      {/* stars */}
      <g fill="#fff">
        {Array.from({ length: 160 }, (_, i) => (
          <circle key={i} cx={rnd(i) * 3600 - 1200} cy={rnd(i + 99) * 420} r={rnd(i + 7) * 1.2 + 0.2} opacity={0.3 + rnd(i + 3) * 0.5} />
        ))}
      </g>
      {/* sister towers, far */}
      <g fill="#1d2338" opacity="0.9">
        <rect x="250" y="380" width="120" height="500" rx="10" />
        <rect x="900" y="300" width="150" height="580" rx="10" />
        <rect x="1080" y="470" width="90" height="410" rx="8" />
        <rect x="-160" y="520" width="110" height="370" rx="8" />
        <rect x="1320" y="420" width="130" height="470" rx="10" />
      </g>
      <g fill="#ffc777" opacity="0.35">
        {Array.from({ length: 90 }, (_, i) => {
          const t = i % 3;
          const bx = [250, 900, 1080][t];
          const bw = [120, 150, 90][t];
          const by = [380, 300, 470][t];
          return rnd(i * 13) > 0.55 ? <rect key={i} x={bx + 10 + rnd(i) * (bw - 26)} y={by + 20 + rnd(i * 2) * 440} width="8" height="5" /> : null;
        })}
      </g>

      {/* the tower */}
      <rect x={x0} y={ELEV.top} width={w} height={ELEV.base - ELEV.top} fill="url(#ev-facade)" />
      {Array.from({ length: floors }, (_, i) => {
        const n = i + 1;
        const top = y(n);
        const off = (n % 2 ? -1 : 1) * 6;
        return (
          <g key={n}>
            {/* glazing */}
            {Array.from({ length: 9 }, (_, k) => {
              const lit = rnd(n * 17 + k) > 0.45;
              return <rect key={k} x={x0 + 8 + k * 21.5} y={top + 7} width="17" height={h - 12} fill={lit ? "#f6c47e" : "#24293d"} opacity={lit ? 0.55 + rnd(n + k) * 0.35 : 1} />;
            })}
            {/* the curved balcony slab */}
            <path
              d={`M${x0 - 16 + off} ${top + 2} Q${x0 - 26 + off} ${top + 5} ${x0 - 16 + off} ${top + 8} H${x1 + 16 + off} Q${x1 + 26 + off} ${top + 5} ${x1 + 16 + off} ${top + 2} Z`}
              fill="#c9ccd8"
              opacity="0.92"
            />
          </g>
        );
      })}
      {/* core strip and crown */}
      <rect x={x0 + 86} y={ELEV.top} width="28" height={ELEV.base - ELEV.top} fill="#1c2033" opacity="0.85" />
      <path d={`M${x0 - 30} ${ELEV.top + 2} Q${x0 - 30} ${ELEV.top - 30} ${x0 + 10} ${ELEV.top - 34} H${x1 - 10} Q${x1 + 30} ${ELEV.top - 30} ${x1 + 30} ${ELEV.top + 2} Z`} fill="#2a2f45" stroke="#f2c06d" strokeWidth="2.5" />

      {/* hover and active glows */}
      {[hover, active].map((f, i) =>
        f ? (
          <g key={i} className="ev-band-glow" data-kind={i ? "active" : "hover"} pointerEvents="none">
            <rect x={x0 - 30} y={y(f) - 2} width={w + 60} height={h + 4} fill="#ffb867" filter="url(#ev-glow)" opacity={i ? 0.75 : 0.4} />
            <rect x={x0 - 18} y={y(f)} width={w + 36} height={h} fill="none" stroke="#ffd9a6" strokeWidth={i ? 1.5 : 1} opacity={i ? 1 : 0.6} />
          </g>
        ) : null,
      )}

      {/* podium, landscape */}
      <rect x={x0 - 60} y={ELEV.base} width={w + 120} height="50" fill="#1a1d2c" />
      <rect x={x0 + 40} y={ELEV.base + 12} width={w - 80} height="38" fill="#f3c07f" opacity="0.8" />
      <circle cx={x0 + w / 2} cy={ELEV.base + 40} r="140" fill="url(#ev-lobby)" />
      <rect x="-1600" y="890" width="4400" height="300" fill="#0b0e18" />
      <g fill="#10150f">
        {Array.from({ length: 76 }, (_, i) => (
          <ellipse key={i} cx={i * 48 - 1200 + rnd(i) * 20} cy={890 - rnd(i + 4) * 10} rx={26 + rnd(i * 2) * 18} ry={34 + rnd(i * 5) * 24} />
        ))}
      </g>
      {/* road light trails */}
      <path d="M-1600 975 C -600 960, 0 962, 400 950 S 1200 925, 2800 935" stroke="#ff6b5e" strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M-1600 985 C -600 972, 20 975, 420 962 S 1220 940, 2800 948" stroke="#ffe2b0" strokeWidth="1.5" fill="none" opacity="0.5" />

      {/* hit areas */}
      {Array.from({ length: floors }, (_, i) => {
        const n = i + 1;
        return (
          <rect
            key={n}
            className="ev-band-hit"
            x={x0 - 30}
            y={y(n)}
            width={w + 60}
            height={h}
            fill="transparent"
            onPointerEnter={(e) => e.pointerType === "mouse" && onHover(n)}
            onClick={() => onPick(n)}
          />
        );
      })}
    </svg>
  );
}

/* ── the floor plate, from above ────────────────────────────────────── */

const PLATE: Record<HomeCode, { x: number; y: number; w: number; h: number; bx: number; by: number; bw: number; bh: number }> = {
  C: { x: 60, y: 60, w: 330, h: 220, bx: 60, by: 36, bw: 330, bh: 24 },
  B: { x: 490, y: 60, w: 290, h: 220, bx: 490, by: 36, bw: 290, bh: 24 },
  D: { x: 60, y: 340, w: 330, h: 220, bx: 60, by: 560, bw: 330, bh: 24 },
  A: { x: 490, y: 340, w: 290, h: 220, bx: 490, by: 560, bw: 290, bh: 24 },
};

type PlateProps = {
  floor: number;
  selected: HomeCode;
  hover: HomeCode | null;
  onPick: (c: HomeCode) => void;
  onHover: (c: HomeCode | null) => void;
};

export function FloorPlate({ floor, selected, hover, onPick, onHover }: PlateProps) {
  return (
    <svg className="ev-plate" viewBox="0 0 840 620" role="group" aria-label={`Floor ${floor} plate: four homes around a central core`}>
      <defs>
        <pattern id="ev-sold" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
        </pattern>
        <pattern id="ev-plate-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.05)" />
        </pattern>
      </defs>
      <rect width="840" height="620" fill="url(#ev-plate-grid)" />
      <g fontFamily="var(--ev-mono)" fontSize="10" letterSpacing="3" fill="rgba(255,255,255,0.5)">
        <text x="420" y="20" textAnchor="middle">
          GARDEN SIDE
        </text>
        <text x="420" y="610" textAnchor="middle">
          CITY SIDE · BOULEVARD
        </text>
      </g>
      {/* corridor and core */}
      <rect x="60" y="280" width="720" height="60" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.25)" />
      <rect x="390" y="60" width="100" height="500" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.35)" />
      <g stroke="rgba(255,255,255,0.35)" fill="none">
        <rect x="402" y="80" width="34" height="40" />
        <rect x="444" y="80" width="34" height="40" />
        <path d="M406 84 L432 116 M432 84 L406 116 M448 84 L474 116 M474 84 L448 116" />
        <rect x="402" y="470" width="76" height="70" />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="402" y1={478 + i * 8} x2="478" y2={478 + i * 8} />
        ))}
      </g>
      <text x="440" y="316" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontFamily="var(--ev-mono)" fontSize="10" letterSpacing="3">
        CORE
      </text>

      {HOME_CODES.map((c) => {
        const p = PLATE[c];
        const home = getHome(c);
        const sold = isSold(floor, c);
        const on = selected === c;
        const hov = hover === c;
        const style = { "--tint": home.tint } as CSSProperties;
        return (
          <g
            key={c}
            className="ev-plot"
            data-on={on ? "" : undefined}
            data-hover={hov ? "" : undefined}
            data-sold={sold ? "" : undefined}
            style={style}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`Home ${c}, ${home.bhk}, ${home.side}${sold ? ", sold" : ", available"}`}
            onPointerEnter={() => onHover(c)}
            onPointerLeave={() => onHover(null)}
            onFocus={() => onHover(c)}
            onBlur={() => onHover(null)}
            onClick={() => onPick(c)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPick(c);
              }
            }}
          >
            <rect className="ev-plot__balc" x={p.bx} y={p.by} width={p.bw} height={p.bh} />
            <rect className="ev-plot__fill" x={p.x} y={p.y} width={p.w} height={p.h} />
            {sold && <rect x={p.x} y={p.y} width={p.w} height={p.h} fill="url(#ev-sold)" pointerEvents="none" />}
            {/* a few inner walls, enough to read as rooms */}
            <g className="ev-plot__walls" pointerEvents="none">
              <line x1={p.x + p.w * 0.34} y1={p.y} x2={p.x + p.w * 0.34} y2={p.y + p.h} />
              <line x1={p.x} y1={p.y + p.h * 0.5} x2={p.x + p.w * 0.34} y2={p.y + p.h * 0.5} />
              <line x1={p.x + p.w * 0.34} y1={c === "C" || c === "B" ? p.y + p.h * 0.42 : p.y + p.h * 0.58} x2={p.x + p.w} y2={c === "C" || c === "B" ? p.y + p.h * 0.42 : p.y + p.h * 0.58} />
              <line x1={p.x + p.w * 0.7} y1={c === "C" || c === "B" ? p.y : p.y + p.h * 0.58} x2={p.x + p.w * 0.7} y2={c === "C" || c === "B" ? p.y + p.h * 0.42 : p.y + p.h} />
            </g>
            <text className="ev-plot__code" x={p.x + p.w / 2} y={p.y + p.h / 2 + 4} textAnchor="middle" pointerEvents="none">
              {c}
            </text>
            <text className="ev-plot__meta" x={p.x + p.w / 2} y={p.y + p.h / 2 + 30} textAnchor="middle" pointerEvents="none">
              {home.bhk}
              {sold ? " · SOLD" : ""}
            </text>
          </g>
        );
      })}
      {/* compass */}
      <g transform="translate(808 40)" fill="rgba(255,255,255,0.7)" stroke="rgba(255,255,255,0.7)">
        <circle r="14" fill="none" />
        <path d="M0 -11 L5 7 L0 4 L-5 7 Z" stroke="none" />
        <text y="-19" textAnchor="middle" fontSize="9" stroke="none" fontFamily="var(--ev-mono)">
          N
        </text>
      </g>
    </svg>
  );
}

/* ── interiors ──────────────────────────────────────────────────────── */

/** sky through the window; colours come from CSS variables set by the slider */
function WindowSky({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--ev-sky-top)" }} />
          <stop offset="0.7" style={{ stopColor: "var(--ev-sky-mid)" }} />
          <stop offset="1" style={{ stopColor: "var(--ev-sky-low)" }} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
      {/* the sun, sinking */}
      <circle cx={x + w * 0.7} cy={y + h * 0.55} r="34" fill="#ffe2a8" className="ev-sun" />
      {/* skyline beyond */}
      <g fill="#3a3550" opacity="0.85">
        {Array.from({ length: 22 }, (_, i) => {
          const bw = 30 + rnd(i + 40) * 40;
          const bh = 40 + rnd(i + 80) * 120;
          return <rect key={i} x={x + (i / 22) * w} y={y + h - bh} width={bw} height={bh} />;
        })}
      </g>
      <g fill="#ffd28c" className="ev-citylights">
        {Array.from({ length: 50 }, (_, i) => (
          <rect key={i} x={x + rnd(i * 7) * w} y={y + h - rnd(i * 11) * 110} width="3" height="3" />
        ))}
      </g>
    </g>
  );
}

function Mullions({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  return (
    <g fill="#1e1a17">
      <rect x={x - 8} y={y - 8} width={w + 16} height="12" />
      <rect x={x - 8} y={y + h - 4} width={w + 16} height="12" />
      {Array.from({ length: n + 1 }, (_, i) => (
        <rect key={i} x={x + (i * w) / n - 4} y={y} width="8" height={h} />
      ))}
    </g>
  );
}

export function LivingScene() {
  return (
    <svg className="ev-fill" viewBox="0 0 1920 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="ev-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9dccb" />
          <stop offset="1" stopColor="#cdb89f" />
        </linearGradient>
        <linearGradient id="ev-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a6446" />
          <stop offset="1" stopColor="#5b3f2b" />
        </linearGradient>
        <radialGradient id="ev-lamp" r="0.5">
          <stop offset="0" stopColor="#ffd08a" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1920" height="1000" fill="url(#ev-wall)" />
      <rect y="0" width="1920" height="40" fill="#f3ebe0" />
      {/* floor-to-ceiling glazing */}
      <WindowSky id="ev-sky-living" x={620} y={90} w={1080} h={560} />
      <Mullions x={620} y={90} w={1080} h={560} n={4} />
      {/* sheer curtain */}
      <rect x="560" y="70" width="90" height="610" fill="#f5eee4" opacity="0.75" />
      <rect x="1680" y="70" width="70" height="610" fill="#f5eee4" opacity="0.6" />
      {/* floor */}
      <path d="M0 660 H1920 V1000 H0 Z" fill="url(#ev-floor)" />
      <g stroke="#4c3423" strokeWidth="1.5" opacity="0.35">
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1={960 + (i - 8) * 30} y1="660" x2={960 + (i - 8) * 260} y2="1000" />
        ))}
      </g>
      {/* sun patch on the floor */}
      <path d="M700 680 L1600 680 L1900 1000 L760 1000 Z" fill="#ffc985" className="ev-sunpatch" />
      {/* art + console on the left wall */}
      <rect x="120" y="190" width="300" height="200" fill="#b88f6a" />
      <rect x="134" y="204" width="272" height="172" fill="#d8b48b" />
      <path d="M134 330 C 200 270, 260 330, 320 280 S 400 300, 406 290 V376 H134 Z" fill="#8f6a4c" />
      <rect x="90" y="540" width="380" height="18" fill="#3d2c20" />
      <rect x="110" y="558" width="10" height="110" fill="#3d2c20" />
      <rect x="440" y="558" width="10" height="110" fill="#3d2c20" />
      {/* rug */}
      <ellipse cx="1000" cy="880" rx="620" ry="90" fill="#d8c6ae" />
      {/* sofa */}
      <g>
        <rect x="560" y="720" width="760" height="120" rx="22" fill="#c8b6a0" />
        <rect x="580" y="660" width="720" height="90" rx="26" fill="#d6c6b1" />
        <rect x="540" y="700" width="70" height="150" rx="22" fill="#bba891" />
        <rect x="1270" y="700" width="70" height="150" rx="22" fill="#bba891" />
        <rect x="640" y="680" width="140" height="70" rx="16" fill="#9c7a5b" />
        <rect x="1100" y="680" width="140" height="70" rx="16" fill="#7d8b78" />
      </g>
      {/* coffee table */}
      <ellipse cx="960" cy="905" rx="190" ry="34" fill="#2e2119" />
      <ellipse cx="960" cy="898" rx="190" ry="30" fill="#6a4a33" />
      <rect x="900" y="870" width="60" height="18" fill="#efe5d6" />
      {/* floor lamp with glow */}
      <circle cx="1480" cy="520" r="260" fill="url(#ev-lamp)" className="ev-lampglow" />
      <rect x="1476" y="520" width="7" height="330" fill="#2b2119" />
      <path d="M1420 470 H1540 L1515 530 H1445 Z" fill="#f2ddba" />
      <ellipse cx="1480" cy="852" rx="40" ry="8" fill="#2b2119" />
      {/* pendant */}
      <line x1="300" y1="40" x2="300" y2="430" stroke="#2b2119" strokeWidth="2" />
      <circle cx="300" cy="460" r="200" fill="url(#ev-lamp)" className="ev-lampglow" />
      <path d="M260 430 H340 L320 470 H280 Z" fill="#c9a46a" />
      {/* plant */}
      <rect x="1700" y="760" width="90" height="110" rx="10" fill="#3a2b21" />
      <g fill="#4e6b4a">
        <ellipse cx="1720" cy="690" rx="36" ry="80" transform="rotate(-20 1720 690)" />
        <ellipse cx="1770" cy="680" rx="36" ry="90" transform="rotate(18 1770 680)" />
        <ellipse cx="1745" cy="650" rx="30" ry="100" />
      </g>
    </svg>
  );
}

export function KitchenScene() {
  return (
    <svg className="ev-fill" viewBox="0 0 1920 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="ev-kwall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ece2d4" />
          <stop offset="1" stopColor="#d6c4ad" />
        </linearGradient>
        <linearGradient id="ev-kfloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9b79f" />
          <stop offset="1" stopColor="#9d8a72" />
        </linearGradient>
        <radialGradient id="ev-klamp" r="0.5">
          <stop offset="0" stopColor="#ffd08a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffd08a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1920" height="1000" fill="url(#ev-kwall)" />
      <WindowSky id="ev-sky-kitchen" x={1240} y={120} w={560} h={480} />
      <Mullions x={1240} y={120} w={560} h={480} n={2} />
      {/* tall cabinets */}
      <rect x="80" y="110" width="620" height="560" fill="#5a4636" />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={92 + i * 122} y="122" width="112" height="536" fill="#6b5442" />
      ))}
      {/* backsplash + counter run */}
      <rect x="700" y="420" width="500" height="160" fill="#efe7dc" />
      <rect x="700" y="250" width="500" height="120" fill="#6b5442" />
      <rect x="700" y="580" width="500" height="22" fill="#e9e4dc" />
      <rect x="700" y="602" width="500" height="68" fill="#5a4636" />
      <path d="M0 670 H1920 V1000 H0 Z" fill="url(#ev-kfloor)" />
      <path d="M1180 690 L1840 690 L1920 1000 L1100 1000 Z" fill="#ffc985" className="ev-sunpatch" />
      {/* island */}
      <rect x="420" y="700" width="760" height="40" fill="#f1ebe3" />
      <rect x="440" y="740" width="720" height="170" fill="#4a3a2d" />
      {/* bar stools */}
      {[520, 700, 880, 1060].map((x) => (
        <g key={x}>
          <rect x={x} y="810" width="70" height="16" rx="6" fill="#b08860" />
          <rect x={x + 31} y="826" width="8" height="120" fill="#2b2119" />
        </g>
      ))}
      {/* dining table + chairs */}
      <rect x="1320" y="760" width="460" height="22" fill="#6a4a33" />
      <rect x="1350" y="782" width="14" height="150" fill="#3d2c20" />
      <rect x="1736" y="782" width="14" height="150" fill="#3d2c20" />
      {[1360, 1480, 1600].map((x) => (
        <rect key={x} x={x} y="690" width="80" height="70" rx="10" fill="#bba891" />
      ))}
      {/* pendants */}
      {[620, 800, 980, 1550].map((x) => (
        <g key={x}>
          <line x1={x} y1="0" x2={x} y2={x > 1200 ? 520 : 470} stroke="#2b2119" strokeWidth="2" />
          <circle cx={x} cy={x > 1200 ? 560 : 510} r="170" fill="url(#ev-klamp)" className="ev-lampglow" />
          <path d={`M${x - 30} ${x > 1200 ? 520 : 470} H${x + 30} L${x + 20} ${x > 1200 ? 552 : 502} H${x - 20} Z`} fill="#c9a46a" />
        </g>
      ))}
    </svg>
  );
}
