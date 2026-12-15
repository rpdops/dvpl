/**
 * A building drawn as it goes through DVPL's six stages. Not a real project:
 * a plain two-storey base with a four-storey block on it, drawn from a few
 * numbers in a flattened isometric view.
 *
 * Each moving part says when it arrives (data-in) and, if it is temporary,
 * when it goes (data-out), in stages from 0 to 6; BuildStages plays them.
 * Without JavaScript or with reduced motion the finished building shows.
 */

const U = 30; // px per bay
const H = 31; // px per storey
type P = [number, number, number];
const at = ([x, y, z]: P) => `${((x - y) * 0.866 * U).toFixed(1)} ${((x + y) * 0.36 * U - z * H).toFixed(1)}`;
const line = (...p: P[]) => `M${p.map(at).join("L")}`;
const shape = (...p: P[]) => `${line(...p)}Z`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

type Box = { x0: number; x1: number; y0: number; y1: number };
const BASE: Box = { x0: 0, x1: 16, y0: 0, y1: 6 };
const BLOCK: Box = { x0: 3, x1: 12, y0: 1, y1: 5 };
const FLOORS = [BASE, BASE, BLOCK, BLOCK, BLOCK, BLOCK];
const TOP = FLOORS.length;

/** the outline of a box from z0 to z1, as you would see it */
const massing = ({ x0, x1, y0, y1 }: Box, z0: number, z1: number) =>
  shape([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]) +
  line([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]) +
  line([x1, y1, z0], [x1, y1, z1]);

function Floor({ box: { x0, x1, y0, y1 }, z }: { box: Box; z: number }) {
  const s = 0.16; // slab thickness, in storeys
  const t = z + 1;
  const up = 3.08 + z * 0.14;
  const skin = 5.08 + z * 0.1;
  const posts =
    range(x1 - x0 + 1).map((i) => line([x0 + i, y1, z], [x0 + i, y1, t - s])).join("") +
    range(y1 - y0).map((i) => line([x1, y0 + i, z], [x1, y0 + i, t - s])).join("");
  const glass = { lo: z + 0.2, hi: t - 0.24, in: 0.14 };
  const front = range(x1 - x0)
    .map((i) => x0 + i)
    .map((x) => shape([x + glass.in, y1, glass.lo], [x + 1 - glass.in, y1, glass.lo], [x + 1 - glass.in, y1, glass.hi], [x + glass.in, y1, glass.hi]))
    .join("");
  const side = range(y1 - y0)
    .map((i) => y0 + i)
    .map((y) => shape([x1, y + glass.in, glass.lo], [x1, y + 1 - glass.in, glass.lo], [x1, y + 1 - glass.in, glass.hi], [x1, y + glass.in, glass.hi]))
    .join("");
  const roof = shape([x0, y0, t], [x1, y0, t], [x1, y1, t], [x0, y1, t]);
  return (
    <g>
      <g data-k="drop" data-in={`${up},${up + 0.2}`}>
        <path d={posts} strokeWidth={1.6} />
        <path d={roof} className="bd-slab" />
        <path d={shape([x0, y1, t], [x1, y1, t], [x1, y0, t], [x1, y0, t - s], [x1, y1, t - s], [x0, y1, t - s])} className="bd-slab" />
      </g>
      <g data-k="fade" data-in={`${skin},${skin + 0.2}`} stroke="none">
        <path d={shape([x0, y1, z], [x1, y1, z], [x1, y1, t], [x0, y1, t])} fill="#fff" />
        <path d={shape([x1, y1, z], [x1, y0, z], [x1, y0, t], [x1, y1, t])} fill="#c3d8ee" />
        <path d={roof} fill="#e6eff8" />
        <path d={front} className="bd-glass" />
        <path d={side} fill="#4a86c4" />
      </g>
    </g>
  );
}

/** a stack of material on the ground */
const stack = (x: number, y: number, w: number, d: number, layers: number) =>
  range(layers).map((i) => (
    <path
      key={i}
      className="bd-slab"
      d={
        shape([x, y, (i + 1) * 0.22], [x + w, y, (i + 1) * 0.22], [x + w, y + d, (i + 1) * 0.22], [x, y + d, (i + 1) * 0.22]) +
        line([x, y + d, (i + 1) * 0.22], [x, y + d, i * 0.22], [x + w, y + d, i * 0.22], [x + w, y, i * 0.22], [x + w, y, (i + 1) * 0.22]) +
        line([x + w, y + d, i * 0.22], [x + w, y + d, (i + 1) * 0.22])
      }
    />
  ));

const CRANE = { x: 14.2, y: -1.6, z: 9.2 };
/** lattice between two parallel lines */
const lattice = (n: number, a: (i: number) => P, b: (i: number) => P) =>
  line(a(0), a(n)) + line(b(0), b(n)) + line(...range(n + 1).map((i) => (i % 2 ? b(i) : a(i))));

export function BuildDrawing() {
  const { x: cx, y: cy, z: cz } = CRANE;
  return (
    <svg className="bd" viewBox="-262 -282 776 568" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      {/* 1 tender: the site and the volume asked for */}
      <path data-k="draw" data-in="0,0.4" d={shape([-2, -2.6, 0], [18, -2.6, 0], [18, 8, 0], [-2, 8, 0])} strokeOpacity={0.7} />

      {/* 2 planning: setting-out grid and footings */}
      {range(17).map((i) => (
        <path key={i} data-k="draw" data-in={`${1 + i * 0.025},${1.35 + i * 0.025}`} data-out="5.3,5.8" strokeOpacity={0.45} strokeWidth={1} d={line([i, 7.2, 0], [i, -1, 0])} />
      ))}
      {range(7).map((i) => (
        <path key={i} data-k="draw" data-in={`${1.2 + i * 0.04},${1.65 + i * 0.04}`} data-out="5.3,5.8" strokeOpacity={0.45} strokeWidth={1} d={line([-1.2, i, 0], [17.2, i, 0])} />
      ))}
      <path
        data-k="fade"
        data-in="1.6,1.85"
        data-out="3.1,3.3"
        fill="currentColor"
        stroke="none"
        d={range(17).flatMap((x) => range(7).map((y) => shape([x - 0.13, y - 0.13, 0], [x + 0.13, y - 0.13, 0], [x + 0.13, y + 0.13, 0], [x - 0.13, y + 0.13, 0]))).join("")}
      />

      {/* 3 procurement: crane and materials on site */}
      <g data-out="5,5.3">
        <path data-k="draw" data-in="2,2.4" d={lattice(14, (i) => [cx, cy, (i * cz) / 14], (i) => [cx + 0.5, cy, (i * cz) / 14])} />
        <path data-k="draw" data-in="2.35,2.7" d={lattice(16, (i) => [cx + 3 - i * 0.82, cy, cz], (i) => [cx + 3 - i * 0.82, cy, cz + 0.45]) + line([cx + 3, cy, cz + 0.45], [cx + 0.25, cy, cz + 1.5], [cx - 8, cy, cz + 0.45])} />
        <path data-k="fade" data-in="2.6,2.75" className="bd-slab" d={shape([cx + 2, cy, cz], [cx + 3, cy, cz], [cx + 3, cy, cz - 0.7], [cx + 2, cy, cz - 0.7])} />
        <path data-k="draw" data-in="2.65,2.85" d={line([cx - 7, cy, cz], [cx - 7, cy, cz - 1.1])} />
      </g>

      {/* 4 execution, then 6 handover: storey by storey */}
      {FLOORS.map((box, z) => (
        <Floor key={z} box={box} z={z} />
      ))}

      <g data-k="drop" data-in="2.3,2.6" data-out="3.5,3.8">
        {stack(1, 8.8, 3, 1.2, 4)}
      </g>
      <g data-k="drop" data-in="2.45,2.75" data-out="3.2,3.5">
        {stack(5.4, 8.8, 2, 1.2, 3)}
      </g>
      <g data-k="drop" data-in="2.6,2.9" data-out="3.7,4">
        {stack(8.8, 8.8, 4, 0.8, 2)}
      </g>

      {/* 1 again: the volume itself, dashed, until the frame fills it */}
      <g data-out="3.1,3.9" strokeDasharray="5 5" strokeWidth={1.6}>
        <path data-k="fade" data-in="0.1,0.45" d={massing(BASE, 0, 2)} />
        <path data-k="fade" data-in="0.35,0.7" d={massing(BLOCK, 2, TOP)} />
      </g>

      {/* 5 quality: a level passes up the frame and each storey is signed off */}
      <g data-k="scan" data-in="4.05,4.8" data-out="4.85,4.98">
        <path fill="currentColor" fillOpacity={0.28} strokeWidth={2} d={shape([-0.8, -0.8, 0], [16.8, -0.8, 0], [16.8, 6.8, 0], [-0.8, 6.8, 0])} />
      </g>
      {FLOORS.map((b, z) => {
        const [x, y] = at([b.x1, b.y1, z + 0.5]).split(" ").map(Number);
        const t = 4.1 + ((z + 0.7) / TOP) * 0.7;
        return (
          <g key={z} data-k="fade" data-in={`${t},${t + 0.08}`} data-out="5.02,5.2">
            <circle cx={x} cy={y} r={11} fill="#fff" stroke="none" />
            <path d={`M${x - 5} ${y}l3.6 3.8l6.6 -7.4`} stroke="var(--dvpl-blue)" strokeWidth={2.4} />
          </g>
        );
      })}

      {/* 6 handover: planting along the front */}
      {range(7).map((i) => {
        const [x, y] = at([1 + i * 2.4, 7.4, 0]).split(" ").map(Number);
        return (
          <g key={i} data-k="drop" data-in={`${5.5 + i * 0.05},${5.65 + i * 0.05}`}>
            <path d={`M${x} ${y}v-12`} />
            <circle cx={x} cy={y - 18} r={8} fill="#fff" stroke="var(--dvpl-blue)" />
          </g>
        );
      })}
    </svg>
  );
}
