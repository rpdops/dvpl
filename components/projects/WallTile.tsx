import Link from "next/link";
import { SECTOR_LABEL } from "@/content/projects";
import type { Project } from "@/content/types";
import { statusLabel } from "./ProjectCard";

/**
 * One photo tile with the project's name, place and sector. Used by both
 * walls. Where completed and ongoing projects are mixed, it also says which.
 */
export function WallTile({ project: p, showStatus, style }: { project: Project; showStatus?: boolean; style?: React.CSSProperties }) {
  const status = showStatus && statusLabel(p.status);
  return (
    <li className="owall__cell" style={style}>
      <Link href={`/projects/${p.slug}/`} className="owall__tile">
        {p.cover && <img src={p.cover.src} alt={p.cover.alt} decoding="async" />}
        <span className="owall__text">
          <strong>{p.shortName ?? p.name}</strong>
          <span>
            {p.city}, {p.stateCode} · {SECTOR_LABEL[p.sector]}
            {status && ` · ${status}`}
          </span>
        </span>
      </Link>
    </li>
  );
}

/**
 * Widens the last tile so the last row is always full, at each of the three
 * grid widths. `lead` walls have a first tile of 2 by 2 (full width at three
 * across). Read by `.owall__cell:last-child` in globals.css.
 */
export function lastTileFill(count: number, lead: boolean) {
  const fill = (cols: number, cells: number) => {
    const over = cells % cols;
    const span = over ? cols - over + 1 : 1;
    // alone in its row it needs its own height; otherwise it takes its neighbours'
    return { [`--span-${cols}`]: span, [`--ratio-${cols}`]: span === 1 ? "4 / 3" : span === cols ? `${cols * 4} / 3` : "auto" };
  };
  return {
    ...fill(5, lead ? count + 3 : count),
    ...fill(3, lead ? count - 1 : count),
    "--span-2": count % 2 ? 2 : 1,
    "--ratio-2": count % 2 ? "2 / 1" : "1",
  } as React.CSSProperties;
}
