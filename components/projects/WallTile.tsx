import Link from "next/link";
import { SECTOR_LABEL } from "@/content/projects";
import type { Project } from "@/content/types";

/** One photo tile with the project's name, place and sector. Used by both walls. */
export function WallTile({ project: p }: { project: Project }) {
  return (
    <li className="owall__cell">
      <Link href={`/projects/${p.slug}/`} className="owall__tile">
        {p.cover && <img src={p.cover.src} alt={p.cover.alt} decoding="async" />}
        <span className="owall__text">
          <strong>{p.shortName ?? p.name}</strong>
          <span>
            {p.city}, {p.stateCode} · {SECTOR_LABEL[p.sector]}
          </span>
        </span>
      </Link>
    </li>
  );
}
