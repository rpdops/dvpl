import { forwardRef } from "react";
import { EVARAA, fmt, toSqm, type HomeType } from "./data";

/* CAD-style unit plans, drawn from a few rectangles in metres. Presentation
   attributes only (no CSS classes), so the same SVG downloads as a file. */

type Room = { n: string; x: number; y: number; w: number; h: number; label?: boolean; wet?: boolean };
type Opening = { x: number; y: number; len: number; axis: "h" | "v"; flip?: boolean };
type Layout = { W: number; H: number; rooms: Room[]; balconies: Room[]; doors: Opening[]; windows: Opening[] };

const THREE: Layout = {
  W: 15,
  H: 10.5,
  rooms: [
    { n: "Bedroom 2", x: 0, y: 0, w: 4.2, h: 4 },
    { n: "Bath", x: 0, y: 4, w: 2.4, h: 2.2, wet: true },
    { n: "", x: 2.4, y: 4, w: 1.8, h: 2.2, label: false },
    { n: "Bedroom 3", x: 0, y: 6.2, w: 4.2, h: 4.3 },
    { n: "Kitchen", x: 4.2, y: 0, w: 3.6, h: 3.6, wet: true },
    { n: "Foyer", x: 7.8, y: 0, w: 2.8, h: 2.2 },
    { n: "Pwdr", x: 7.8, y: 2.2, w: 1.4, h: 1.4, wet: true },
    { n: "Util", x: 9.2, y: 2.2, w: 1.4, h: 1.4, wet: true },
    { n: "Principal bedroom", x: 10.6, y: 0, w: 4.4, h: 4.4 },
    { n: "Dress", x: 10.6, y: 4.4, w: 1.8, h: 2 },
    { n: "Bath", x: 12.4, y: 4.4, w: 2.6, h: 2, wet: true },
    { n: "Dining", x: 4.2, y: 3.6, w: 6.4, h: 2.8 },
    { n: "Living", x: 4.2, y: 6.4, w: 10.8, h: 4.1 },
  ],
  balconies: [{ n: "Balcony", x: 4.2, y: 10.5, w: 10.8, h: 1.8 }],
  doors: [
    { x: 8.6, y: 0, len: 1.1, axis: "h" },
    { x: 1.4, y: 4, len: 0.9, axis: "h", flip: true },
    { x: 4.2, y: 4.4, len: 0.9, axis: "v", flip: true },
    { x: 2.6, y: 6.2, len: 0.9, axis: "h" },
    { x: 2.4, y: 4.6, len: 0.75, axis: "v", flip: true },
    { x: 11.2, y: 4.4, len: 0.9, axis: "h" },
    { x: 12.4, y: 4.6, len: 0.75, axis: "v" },
    { x: 13.2, y: 6.4, len: 0.9, axis: "h", flip: true },
    { x: 7.9, y: 3.6, len: 0.75, axis: "h", flip: true },
    { x: 9.5, y: 3.6, len: 0.75, axis: "h", flip: true },
    { x: 5.4, y: 3.6, len: 1.0, axis: "h" },
    { x: 6.6, y: 10.5, len: 2.4, axis: "h", flip: true },
    { x: 11, y: 10.5, len: 2.4, axis: "h", flip: true },
  ],
  windows: [
    { x: 0.8, y: 0, len: 2.6, axis: "h" },
    { x: 0, y: 7.2, len: 2.4, axis: "v" },
    { x: 0.9, y: 10.5, len: 2.4, axis: "h" },
    { x: 5, y: 0, len: 2, axis: "h" },
    { x: 11.6, y: 0, len: 2.6, axis: "h" },
    { x: 15, y: 1, len: 2.4, axis: "v" },
    { x: 15, y: 7.2, len: 2.4, axis: "v" },
  ],
};

const FOUR: Layout = {
  W: 18,
  H: 11.5,
  rooms: [
    { n: "Bedroom 2", x: 0, y: 0, w: 4.4, h: 4 },
    { n: "Bath", x: 0, y: 4, w: 2.4, h: 2.2, wet: true },
    { n: "Bath", x: 2.4, y: 4, w: 2, h: 2.2, wet: true },
    { n: "Bedroom 3", x: 0, y: 6.2, w: 4.4, h: 5.3 },
    { n: "Kitchen", x: 4.4, y: 0, w: 3.8, h: 3.8, wet: true },
    { n: "Util", x: 8.2, y: 0, w: 2, h: 1.9, wet: true },
    { n: "Pwdr", x: 8.2, y: 1.9, w: 2, h: 1.9, wet: true },
    { n: "Foyer", x: 10.2, y: 0, w: 2.6, h: 3.8 },
    { n: "Principal bedroom", x: 12.8, y: 0, w: 5.2, h: 4.4 },
    { n: "Walk-in", x: 12.8, y: 4.4, w: 2, h: 2.4 },
    { n: "Bath", x: 14.8, y: 4.4, w: 3.2, h: 2.4, wet: true },
    { n: "Bedroom 4 / Study", x: 4.4, y: 3.8, w: 3.8, h: 3.6 },
    { n: "Family", x: 4.4, y: 7.4, w: 3.8, h: 4.1 },
    { n: "Dining", x: 8.2, y: 3.8, w: 4.6, h: 3 },
    { n: "Living", x: 8.2, y: 6.8, w: 9.8, h: 4.7 },
  ],
  balconies: [
    { n: "Balcony", x: 4.4, y: 11.5, w: 15.4, h: 1.8 },
    { n: "", x: 18, y: 4.4, w: 1.8, h: 7.1, label: false },
  ],
  doors: [
    { x: 11, y: 0, len: 1.1, axis: "h" },
    { x: 3.3, y: 4, len: 0.9, axis: "h", flip: true },
    { x: 1, y: 6.2, len: 0.8, axis: "h", flip: true },
    { x: 3.2, y: 6.2, len: 0.9, axis: "h" },
    { x: 4.4, y: 4.6, len: 0.9, axis: "v" },
    { x: 8.2, y: 4.6, len: 0.9, axis: "v", flip: true },
    { x: 8.2, y: 8.2, len: 1.2, axis: "v", flip: true },
    { x: 13.6, y: 4.4, len: 0.9, axis: "h" },
    { x: 14.8, y: 4.6, len: 0.75, axis: "v" },
    { x: 13.4, y: 6.8, len: 0.9, axis: "h", flip: true },
    { x: 8.6, y: 3.8, len: 0.8, axis: "h", flip: true },
    { x: 5.8, y: 3.8, len: 1.0, axis: "h" },
    { x: 10.2, y: 11.5, len: 2.4, axis: "h", flip: true },
    { x: 14.4, y: 11.5, len: 2.4, axis: "h", flip: true },
    { x: 18, y: 8.6, len: 1.6, axis: "v", flip: true },
  ],
  windows: [
    { x: 0.9, y: 0, len: 2.6, axis: "h" },
    { x: 0, y: 7.4, len: 2.8, axis: "v" },
    { x: 1, y: 11.5, len: 2.4, axis: "h" },
    { x: 5.2, y: 0, len: 2.2, axis: "h" },
    { x: 13.8, y: 0, len: 3.2, axis: "h" },
    { x: 18, y: 1, len: 2.4, axis: "v" },
    { x: 5.2, y: 11.5, len: 2.2, axis: "h" },
  ],
};

const S = 46; // px per metre
const M = 96; // margin
const INK = "#16181c";
const FAINT = "#9aa0a8";
const MONO = "IBM Plex Mono, ui-monospace, Menlo, monospace";

export function layoutFor(home: HomeType) {
  return home.bhk === "4 BHK" ? FOUR : THREE;
}

type Props = { home: HomeType; floor: number; title?: string };

export const PlanSvg = forwardRef<SVGSVGElement, Props>(function PlanSvg({ home, floor, title }, ref) {
  const L = layoutFor(home);
  const X = (m: number) => M + m * S;
  const Y = (m: number) => M + m * S;
  const extraW = L.balconies.reduce((a, b) => Math.max(a, b.x + b.w), L.W);
  const extraH = L.balconies.reduce((a, b) => Math.max(a, b.y + b.h), L.H);
  const vw = X(extraW) + M + 40;
  const vh = Y(extraH) + M + 70;
  const label = title ?? `Floor plan of Home ${home.code}, ${home.bhk}, floor ${floor}`;

  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${vw} ${vh}`} role="img" aria-label={label} fontFamily={MONO}>
      <title>{label}</title>
      <defs>
        <pattern id={`hatch-${home.code}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke={FAINT} strokeWidth="0.8" />
        </pattern>
        <pattern id={`tile-${home.code}`} width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M14 0H0V14" fill="none" stroke="#d9dde2" strokeWidth="0.7" />
        </pattern>
        <pattern id="ev-grid" width={S} height={S} patternUnits="userSpaceOnUse" x={M} y={M}>
          <path d={`M${S} 0H0V${S}`} fill="none" stroke="#eef0f2" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={vw} height={vh} fill="#ffffff" />
      <rect width={vw} height={vh} fill="url(#ev-grid)" />

      {/* balconies */}
      {L.balconies.map((b, i) => (
        <g key={`b${i}`}>
          <rect x={X(b.x)} y={Y(b.y)} width={b.w * S} height={b.h * S} fill={`url(#hatch-${home.code})`} stroke={INK} strokeWidth="1.5" />
          {b.label !== false && (
            <text x={X(b.x + b.w / 2)} y={Y(b.y + b.h / 2) + 4} textAnchor="middle" fontSize="11" letterSpacing="2" fill={INK}>
              <tspan style={{ paintOrder: "stroke" }} stroke="#fff" strokeWidth="5">
                BALCONY · {fmt(home.balconySqft)} SQ FT
              </tspan>
            </text>
          )}
        </g>
      ))}

      {/* rooms: wet rooms tiled, inner walls */}
      {L.rooms.map((r, i) => (
        <rect key={`r${i}`} x={X(r.x)} y={Y(r.y)} width={r.w * S} height={r.h * S} fill={r.wet ? `url(#tile-${home.code})` : "#fff"} stroke={INK} strokeWidth="4" />
      ))}
      {/* outer wall */}
      <rect x={X(0)} y={Y(0)} width={L.W * S} height={L.H * S} fill="none" stroke={INK} strokeWidth="9" />

      {/* windows: cut the wall, three thin lines */}
      {L.windows.map((w, i) => {
        const h = w.axis === "h";
        const x = X(w.x);
        const y = Y(w.y);
        const len = w.len * S;
        return (
          <g key={`w${i}`}>
            <rect x={h ? x : x - 6} y={h ? y - 6 : y} width={h ? len : 12} height={h ? 12 : len} fill="#fff" />
            {[-5, 0, 5].map((o) => (
              <line key={o} x1={h ? x : x + o} y1={h ? y + o : y} x2={h ? x + len : x + o} y2={h ? y + o : y + len} stroke={INK} strokeWidth="1" />
            ))}
          </g>
        );
      })}

      {/* doors: a gap, a leaf, a swing */}
      {L.doors.map((d, i) => {
        const x = X(d.x);
        const y = Y(d.y);
        const len = d.len * S;
        const s = d.flip ? -1 : 1;
        if (d.axis === "h") {
          return (
            <g key={`d${i}`}>
              <rect x={x} y={y - 6} width={len} height={12} fill="#fff" />
              <line x1={x} y1={y} x2={x} y2={y + s * len} stroke={INK} strokeWidth="1.6" />
              <path d={`M${x} ${y + s * len} A${len} ${len} 0 0 ${s > 0 ? 0 : 1} ${x + len} ${y}`} fill="none" stroke={FAINT} strokeWidth="1" strokeDasharray="3 3" />
            </g>
          );
        }
        return (
          <g key={`d${i}`}>
            <rect x={x - 6} y={y} width={12} height={len} fill="#fff" />
            <line x1={x} y1={y} x2={x + s * len} y2={y} stroke={INK} strokeWidth="1.6" />
            <path d={`M${x + s * len} ${y} A${len} ${len} 0 0 ${s > 0 ? 1 : 0} ${x} ${y + len}`} fill="none" stroke={FAINT} strokeWidth="1" strokeDasharray="3 3" />
          </g>
        );
      })}

      {/* labels */}
      {L.rooms.map((r, i) =>
        r.label === false || !r.n ? null : (
          <g key={`l${i}`} textAnchor="middle">
            <text x={X(r.x + r.w / 2)} y={Y(r.y + r.h / 2) - (r.w * r.h > 4 ? 2 : -3)} fontSize={r.w < 2.2 ? 9 : 12} fill={INK} letterSpacing="1.5">
              {r.n.toUpperCase()}
            </text>
            {r.w * r.h > 4 && (
              <text x={X(r.x + r.w / 2)} y={Y(r.y + r.h / 2) + 15} fontSize="10" fill={FAINT}>
                {r.w.toFixed(1)} × {r.h.toFixed(1)} m
              </text>
            )}
          </g>
        ),
      )}

      {/* overall dimensions */}
      <g stroke={INK} strokeWidth="1" fill={INK} fontSize="11">
        <line x1={X(0)} y1={M - 44} x2={X(L.W)} y2={M - 44} />
        <line x1={X(0)} y1={M - 54} x2={X(0)} y2={M - 20} />
        <line x1={X(L.W)} y1={M - 54} x2={X(L.W)} y2={M - 20} />
        <line x1={X(0) - 5} y1={M - 39} x2={X(0) + 5} y2={M - 49} />
        <line x1={X(L.W) - 5} y1={M - 39} x2={X(L.W) + 5} y2={M - 49} />
        <text x={X(L.W / 2)} y={M - 52} textAnchor="middle" stroke="none">
          {L.W.toFixed(2)} m
        </text>
        <line x1={M - 44} y1={Y(0)} x2={M - 44} y2={Y(L.H)} />
        <line x1={M - 54} y1={Y(0)} x2={M - 20} y2={Y(0)} />
        <line x1={M - 54} y1={Y(L.H)} x2={M - 20} y2={Y(L.H)} />
        <line x1={M - 49} y1={Y(0) + 5} x2={M - 39} y2={Y(0) - 5} />
        <line x1={M - 49} y1={Y(L.H) + 5} x2={M - 39} y2={Y(L.H) - 5} />
        <text x={M - 52} y={Y(L.H / 2)} textAnchor="middle" stroke="none" transform={`rotate(-90 ${M - 52} ${Y(L.H / 2)})`}>
          {L.H.toFixed(2)} m
        </text>
      </g>

      {/* north arrow */}
      <g transform={`translate(${vw - 58} ${M - 30})`} fill={INK} stroke={INK}>
        <circle r="20" fill="none" strokeWidth="1" />
        <path d="M0 -16 L7 10 L0 5 L-7 10 Z" strokeWidth="1" />
        <text y="-25" textAnchor="middle" fontSize="11" stroke="none">
          N
        </text>
      </g>

      {/* scale bar and title block */}
      <g transform={`translate(${M} ${vh - 46})`} fontSize="10" fill={INK}>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={i * S} y="0" width={S} height="6" fill={i % 2 ? "#fff" : INK} stroke={INK} strokeWidth="1" />
        ))}
        {[0, 1, 5].map((m) => (
          <text key={m} x={m * S} y="22" textAnchor="middle">
            {m === 5 ? "5 m" : m}
          </text>
        ))}
      </g>
      <g fontSize="10" fill={INK} textAnchor="end" letterSpacing="1.5">
        <text x={vw - 40} y={vh - 52}>
          {EVARAA.wordmark} · FLOOR {floor} · HOME {home.code} · {home.bhk}
        </text>
        <text x={vw - 40} y={vh - 36} fill={FAINT}>
          CARPET {fmt(home.carpetSqft)} SQ FT ({toSqm(home.carpetSqft)} SQ M) · ILLUSTRATIVE, NOT FOR CONSTRUCTION
        </text>
      </g>
    </svg>
  );
});
