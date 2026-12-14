import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { PROJECTS, SECTOR_LABEL } from "@/content/projects";
import { CAPABILITIES, EXECUTION } from "@/content/site";
import type { Sector } from "@/content/types";
import Link from "next/link";

export const metadata: Metadata = { title: "Infrastructure", description: "DVPL Infra: EPC for government buildings, campuses, hospitals, roads, railways, water and industry." };

export default function InfraPage() {
  const sectors = Object.keys(SECTOR_LABEL) as Sector[];
  return (
    <>
      <PageHead
        crumb="Infrastructure"
        title="DVPL Infra"
        lead="The company’s established engineering, procurement and construction business, building for government departments, public-sector undertakings and private clients."
      />
      <section id="we-build" className="section wrap" aria-labelledby="i-cap">
        <SectionIndex label="We build" />
        <h2 id="i-cap" className="sr-only">
          Capabilities
        </h2>
        <ul className="caplist">
          {CAPABILITIES.map((c, i) => (
            <li key={c.id}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span>
                <strong style={{ fontWeight: 560 }}>{c.name}</strong>
                <br />
                <span className="small muted">{c.text}</span>
              </span>
            </li>
          ))}
        </ul>
        <ol className="steps mt-9">
          {EXECUTION.map((s) => (
            <li className="step" key={s.step}>
              <span className="step__n">{s.step}</span>
              <h3 className="step__name">{s.name}</h3>
              <p className="step__text">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      {sectors.map((sec) => {
        const list = PROJECTS.filter((p) => p.vertical === "infra" && p.sector === sec && p.cover);
        if (!list.length) return null;
        return (
          <section key={sec} className="section wrap" aria-labelledby={`i-${sec}`}>
            <h2 id={`i-${sec}`} className="h2 mb-8">
              {SECTOR_LABEL[sec]}
            </h2>
            <Assembly
              items={list.slice(0, list.length >= 6 ? 6 : list.length >= 3 ? 3 : list.length).map((p) => ({
                src: p.cover!.src,
                alt: p.cover!.alt,
                caption: p.shortName ?? p.name,
                note: p.city,
                href: `/projects/${p.slug}/`,
              }))}
            />
            <p className="mt-6">
              <Link className="arrow" href={`/projects/?sector=${sec}`}>
                All {SECTOR_LABEL[sec].toLowerCase()} projects
              </Link>
            </p>
          </section>
        );
      })}
    </>
  );
}
