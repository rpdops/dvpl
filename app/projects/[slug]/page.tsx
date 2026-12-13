import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { Spec } from "@/components/ui/Spec";
import { ProjectCard, Status } from "@/components/projects/ProjectCard";
import { getProject, PROJECTS, relatedProjects, SECTOR_LABEL } from "@/content/projects";
import { SOURCES } from "@/content/sources";

export const dynamicParams = false;
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: p.name, description: p.summary ?? `${p.name}, ${p.city}, ${p.state}. ${SECTOR_LABEL[p.sector]} project by DVPL.` } : {};
}

const VERTICAL = { infra: "DVPL Infra", realty: "DVPL Realty", mining: "Mining" } as const;
const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const related = relatedProjects(p);
  const official = p.sources.filter((s) => s !== "live" && s !== "profile").map((s) => SOURCES[s]).filter((s) => s?.url);

  return (
    <article>
      <header className="phead wrap" style={{ paddingBottom: 48 }}>
        <nav className="crumbs mono" aria-label="Breadcrumb">
          <Link href="/">DVPL</Link>
          <span aria-hidden>/</span>
          <Link href="/projects/">Projects</Link>
          <span aria-hidden>/</span>
          <span>{p.shortName ?? p.name}</span>
        </nav>
        <div className="grid" style={{ marginTop: 24 }}>
          <h1 className="h1 c-1-9">{p.name}</h1>
          <p className="c-10-13" style={{ alignSelf: "end" }}>
            {p.city}, {p.state}
            <br />
            {SECTOR_LABEL[p.sector]}
            <br />
            <Status status={p.status} />
          </p>
        </div>
      </header>

      <div className="wrap">
        {p.cover ? (
          <Assembly items={[{ src: p.cover.src, alt: p.cover.alt, caption: p.cover.note ?? `Photo: ${p.cover.credit}`, col: "1 / -1", ratio: 21 / 9, from: "left" }]} />
        ) : (
          <div className="pcard__noimg mono" style={{ aspectRatio: "21/9" }}>
            Photograph to be supplied by DVPL
          </div>
        )}
      </div>

      <section className="section wrap" aria-labelledby="p-spec">
        <SectionIndex label="Project record" />
        <div className="grid" style={{ rowGap: 48 }}>
          <div className="c-1-6">
            <h2 id="p-spec" className="sr-only">
              Project record
            </h2>
            {p.summary ? <p className="lead">{p.summary}</p> : <p className="lead">{p.name} in {p.city}, {p.state}: a {SECTOR_LABEL[p.sector].toLowerCase()} project.</p>}
            {p.milestones?.map((m) => (
              <p key={m.date} className="mt-6">
                <span className="muted">{fmt(m.date)}</span>
                <br />
                {m.label}
              </p>
            ))}
          </div>
          <div className="c-7-13">
            <Spec
              rows={[
                ["Project", p.name],
                ["Vertical", VERTICAL[p.vertical]],
                ["Sector", SECTOR_LABEL[p.sector]],
                ["Client", p.client],
                ["Location", `${p.city}, ${p.state}, India`],
                ["Scope", p.scope],
                ["Status", <Status key="s" status={p.status} />],
                ["Certification", p.certifications?.join(", ")],
                ["Recognition", p.awards?.join(", ")],
              ]}
            />
            {official.length > 0 && (
              <p className="mt-5">
                Public record:{" "}
                {official.map((s, i) => (
                  <span key={s!.id}>
                    {i > 0 && " · "}
                    <a className="link" href={s!.url} rel="noopener">
                      {s!.label.split(":")[0]}
                    </a>
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </section>

      {p.gallery && p.gallery.length > 0 && (
        <section className="section wrap" aria-labelledby="p-gal">
          <SectionIndex label="Gallery" />
          <h2 id="p-gal" className="sr-only">
            Gallery
          </h2>
          <Assembly
            items={p.gallery.map((g, i) => ({
              src: g.src,
              alt: g.alt,
              caption: g.alt,
              note: g.note ?? `Photo: ${g.credit}`,
              col: i % 2 ? "7 / span 6" : "1 / span 5",
              ratio: i % 2 ? 3 / 2 : 4 / 5,
              offset: i % 2 ? 8 : 0,
            }))}
          />
        </section>
      )}

      <section className="section wrap concrete" aria-labelledby="p-rel">
        <SectionIndex label="Related projects" />
        <h2 id="p-rel" className="sr-only">
          Related projects
        </h2>
        <div className="results">
          {related.map((r) => (
            <ProjectCard key={r.slug} project={r} />
          ))}
        </div>
        <p className="mt-7">
          <Link className="btn" href="/projects/">
            Back to the directory
          </Link>
        </p>
      </section>
    </article>
  );
}
