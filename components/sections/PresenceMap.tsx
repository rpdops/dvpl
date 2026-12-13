import { PROJECTS } from "@/content/projects";

/**
 * National presence as a survey sheet: an equirectangular graticule with
 * project locations plotted at their real coordinates. No country outline
 * is drawn (no licensed boundary data); the grid itself is the map.
 */
const LAT: [number, number] = [14, 31];
const LNG: [number, number] = [72, 88];
const W = 600;
const H = 640;
const x = (lng: number) => ((lng - LNG[0]) / (LNG[1] - LNG[0])) * W;
const y = (lat: number) => H - ((lat - LAT[0]) / (LAT[1] - LAT[0])) * H;

export function presenceByCity() {
  const m = new Map<string, { city: string; state: string; stateCode: string; coords: [number, number]; completed: number; ongoing: number }>();
  for (const p of PROJECTS) {
    if (!p.coords || p.status === "unconfirmed") continue;
    const k = `${p.city}|${p.state}`;
    const e = m.get(k) ?? { city: p.city, state: p.state, stateCode: p.stateCode, coords: p.coords, completed: 0, ongoing: 0 };
    if (p.status === "completed") e.completed++;
    else e.ongoing++;
    m.set(k, e);
  }
  return Array.from(m.values());
}

export function PresenceMap() {
  const pts = presenceByCity();
  const lats = [14, 18, 22, 26, 30];
  const lngs = [72, 76, 80, 84, 88];
  const minorLat = Array.from({ length: LAT[1] - LAT[0] + 1 }, (_, i) => LAT[0] + i);
  const minorLng = Array.from({ length: LNG[1] - LNG[0] + 1 }, (_, i) => LNG[0] + i);
  // one code label per state, at the mean of its cities
  const states = new Map<string, { code: string; lat: number; lng: number; n: number }>();
  for (const p of pts) {
    const e = states.get(p.state) ?? { code: p.stateCode, lat: 0, lng: 0, n: 0 };
    e.lat += p.coords[0];
    e.lng += p.coords[1];
    e.n++;
    states.set(p.state, e);
  }
  return (
    <svg className="map" viewBox={`-40 -20 ${W + 60} ${H + 50}`} role="img" aria-labelledby="map-title map-desc">
      <title id="map-title">DVPL project locations</title>
      <desc id="map-desc">
        {pts.length} cities plotted by latitude and longitude. Filled squares mark completed work, open squares ongoing work.
      </desc>
      {minorLat.map((l) => (
        <line key={`mlat${l}`} className="grat-minor" x1={0} x2={W} y1={y(l)} y2={y(l)} />
      ))}
      {minorLng.map((l) => (
        <line key={`mlng${l}`} className="grat-minor" y1={0} y2={H} x1={x(l)} x2={x(l)} />
      ))}
      {lats.map((l) => (
        <g key={`lat${l}`}>
          <line className="grat" x1={0} x2={W} y1={y(l)} y2={y(l)} />
          <text className="grat-label" x={-8} y={y(l) + 3} textAnchor="end">
            {l}°N
          </text>
        </g>
      ))}
      {lngs.map((l) => (
        <g key={`lng${l}`}>
          <line className="grat" y1={0} y2={H} x1={x(l)} x2={x(l)} />
          <text className="grat-label" x={x(l)} y={H + 16} textAnchor="middle">
            {l}°E
          </text>
        </g>
      ))}
      {pts.map((p) => {
        const cx = x(p.coords[1]);
        const cy = y(p.coords[0]);
        const n = p.completed + p.ongoing;
        const s = 7 + Math.min(n, 8) * 1.6;
        return (
          <a key={p.city + p.state} href={`/projects/?state=${encodeURIComponent(p.state)}`}>
            <title>{`${p.city}, ${p.state}: ${p.completed} completed, ${p.ongoing} ongoing`}</title>
            <rect className={p.completed ? "pt-c" : "pt-o"} x={cx - s / 2} y={cy - s / 2} width={s} height={s} />
            {p.ongoing > 0 && p.completed > 0 && <rect className="pt-o" x={cx - s / 2 - 3} y={cy - s / 2 - 3} width={s + 6} height={s + 6} />}
          </a>
        );
      })}
      {Array.from(states.values()).map((st) => (
        <text key={st.code} className="state-code" x={x(st.lng / st.n) + 12} y={y(st.lat / st.n) + 16}>
          {st.code}
        </text>
      ))}
      {/* survey crosshair on the headline project */}
      <g stroke="rgba(191,232,255,.6)" strokeWidth={1}>
        <line x1={x(81.633) - 18} x2={x(81.633) + 18} y1={y(21.233)} y2={y(21.233)} />
        <line y1={y(21.233) - 18} y2={y(21.233) + 18} x1={x(81.633)} x2={x(81.633)} />
      </g>
      <text x={x(81.633) + 22} y={y(21.233) - 10} style={{ fill: "#cfe9ff" }}>
        Vidhan Sabha · Nava Raipur
      </text>
    </svg>
  );
}

export function StateList() {
  const pts = presenceByCity();
  const byState = new Map<string, { code: string; completed: number; ongoing: number }>();
  for (const p of pts) {
    const e = byState.get(p.state) ?? { code: p.stateCode, completed: 0, ongoing: 0 };
    e.completed += p.completed;
    e.ongoing += p.ongoing;
    byState.set(p.state, e);
  }
  const rows = Array.from(byState.entries()).sort((a, b) => b[1].completed + b[1].ongoing - (a[1].completed + a[1].ongoing));
  return (
    <ul className="statelist">
      {rows.map(([state, e]) => (
        <li key={state}>
          <span className="mono">{e.code}</span>
          <a className="link" href={`/projects/?state=${encodeURIComponent(state)}`}>
            {state}
          </a>
          <span className="mono">
            {e.completed} done · {e.ongoing} on
          </span>
        </li>
      ))}
    </ul>
  );
}
