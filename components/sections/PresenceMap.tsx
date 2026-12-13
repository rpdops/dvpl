import { PROJECTS, SECTOR_LABEL } from "@/content/projects";
import { PresenceExplorer, type PresenceProject } from "./PresenceExplorer";

/**
 * National presence: every confirmed project with a location, plotted on
 * the India outline by its city-level coordinates (from the live site's
 * presence map). Unconfirmed projects are left off.
 */
export function presenceProjects(): PresenceProject[] {
  return PROJECTS.filter((p) => p.coords && p.status !== "unconfirmed").map((p) => ({
    slug: p.slug,
    name: p.shortName ?? p.name,
    city: p.city,
    state: p.state,
    sector: SECTOR_LABEL[p.sector],
    status: p.status as "completed" | "ongoing",
    coords: p.coords!,
    cover: p.cover?.src,
  }));
}

export function PresenceMap({ initial = "chhattisgarh-vidhan-sabha" }: { initial?: string }) {
  return <PresenceExplorer projects={presenceProjects()} initial={initial} />;
}
