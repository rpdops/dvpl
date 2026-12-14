import Link from "next/link";
import type { Project } from "@/content/types";
import { SECTOR_LABEL } from "@/content/projects";

export const statusLabel = (s: Project["status"]) => (s === "completed" ? "Completed" : s === "ongoing" ? "Ongoing" : "");

export function Status({ status }: { status: Project["status"] }) {
  if (status === "unconfirmed") return null;
  return <span className={`status status--${status}`}>{statusLabel(status)}</span>;
}

export function ProjectCard({ project, lead, priority }: { project: Project; lead?: boolean; priority?: boolean }) {
  return (
    <Link href={`/projects/${project.slug}/`} className={`pcard ${lead ? "pcard--lead" : ""}`}>
      <div className="pcard__img">
        {project.cover ? (
          <img src={project.cover.src} alt={project.cover.alt} loading={priority ? "eager" : "lazy"} decoding="async" />
        ) : (
          <div className="pcard__noimg" aria-hidden>
            <span>{SECTOR_LABEL[project.sector]}</span>
            <strong>{project.city}</strong>
          </div>
        )}
      </div>
      <div className="pcard__body">
        <h3 className="pcard__name">{project.shortName ?? project.name}</h3>
        <span className="pcard__id mono">{project.id}</span>
        <p className="pcard__meta mono">
          <span>
            {project.city}, {project.stateCode}
          </span>
          <span>{SECTOR_LABEL[project.sector]}</span>
          <Status status={project.status} />
        </p>
      </div>
    </Link>
  );
}
