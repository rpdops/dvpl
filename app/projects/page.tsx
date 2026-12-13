import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHead } from "@/components/ui/PageHead";
import { ProjectDirectory } from "@/components/projects/ProjectDirectory";
import { PROJECTS } from "@/content/projects";

export const metadata: Metadata = { title: "Projects", description: "Directory of DVPL projects by sector, state and status." };

export default function ProjectsPage() {
  const done = PROJECTS.filter((p) => p.status === "completed").length;
  const on = PROJECTS.filter((p) => p.status === "ongoing").length;
  return (
    <>
      <PageHead
        crumb="Projects"
        title="Project directory"
        lead={`${PROJECTS.length} projects on record: ${done} completed, ${on} ongoing. Search by name, client, city or state, or filter by sector.`}
      />
      <section className="wrap" style={{ paddingBottom: "var(--section)" }}>
        <Suspense>
          <ProjectDirectory />
        </Suspense>
      </section>
    </>
  );
}
