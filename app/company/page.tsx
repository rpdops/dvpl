import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Spec } from "@/components/ui/Spec";
import { Assembly } from "@/components/ui/Assembly";
import { ClientGrid, LeadershipDirectory } from "@/components/sections/Directory";
import { COMPANY, CREDENTIALS, FEATURES, LEADERSHIP_MESSAGE, METRICS, MISSION, ORG_STRUCTURE, TIMELINE } from "@/content/company";
import { MetricGrid } from "@/components/ui/MetricGrid";
import { Signature } from "@/components/sections/Signature";
import { getProject, PROJECTS } from "@/content/projects";
import { CityScroll, type City } from "@/components/sections/CityScroll";
import { projectLatLng } from "@/content/indiaMap";

export const metadata: Metadata = { title: "Company", description: "History, leadership and organisation of Dee Vee Projects Limited." };

/** Every confirmed project city, once, in project-list order (landmarks first). */
function projectCities(): City[] {
  const seen = new Map<string, City>();
  for (const p of PROJECTS) {
    if (p.status === "unconfirmed" || !p.coords || seen.has(p.city)) continue;
    seen.set(p.city, { name: p.city, state: p.state, ...projectLatLng(p.coords[0], p.coords[1]) });
  }
  return [...seen.values()];
}

export default function CompanyPage() {
  const ph = (slug: string) => {
    const p = getProject(slug)!;
    return { src: p.cover!.src, alt: p.cover!.alt, caption: p.shortName ?? p.name, note: p.city, href: `/projects/${p.slug}/` };
  };

  return (
    <>
      <PageHead
        crumb="Our Journey"
        title="Built in Chhattisgarh. Building across India."
        lead="Dee Vee Projects Limited grew from M/S Patel Enterprises, founded in 1989 by Shri Nanji Bhai Patel, into an EPC company working in 13 states for central and state government, public-sector and private clients."
      />

      <section id="about" className="section wrap" aria-label="About DVPL">
        <Assembly
          cols={4}
          ratio={4 / 3}
          items={[
            { src: "/media/dvpl/hse.webp", alt: "DVPL site safety briefing with workers in hard hats", caption: "Site safety briefing", note: "Photo: DVPL" },
            { ...ph("parliament-complex-external-areas") },
            { ...ph("hudco-integrated-office-noida") },
            { ...ph("esic-hospital-indore") },
          ]}
        />
      </section>

      <CityScroll
        cities={projectCities()}
        statement={`DVPL builds for clients in ${METRICS.find((m) => m.id === "states")?.value ?? 13} states, and takes care of every stage of the work, from tender to handover.`}
      />

      <section id="history" className="section wrap" aria-labelledby="c-history">
        <SectionIndex label="Our journey through time" />
        <h2 id="c-history" className="h2 mb-8">
          From Patel Enterprises to Dee Vee Projects.
        </h2>
        <ol className="timeline" data-reveal="timeline">
          {TIMELINE.map((t, i) => {
            const next = TIMELINE[i + 1];
            const gap = next ? Number(next.year.slice(-4)) - Number(t.year.slice(-4)) : 0;
            return (
              <li className="timeline__step" key={t.title} style={{ "--i": i } as CSSProperties}>
                {gap > 0 && (
                  <span className="timeline__gap" aria-hidden>
                    {gap} years
                  </span>
                )}
                <span className="timeline__year">{t.year}</span>
                <h3 className="timeline__name">{t.title}</h3>
                <p className="timeline__text">{t.text}</p>
                {t.photo && (
                  <figure className="timeline__img">
                    <img src={t.photo.src} alt={t.photo.alt} loading="lazy" decoding="async" />
                    <figcaption>{t.photo.credit}</figcaption>
                  </figure>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="section wrap" aria-labelledby="c-mission">
        <SectionIndex label="Mission, vision, values" />
        <h2 id="c-mission" className="sr-only">
          Mission, vision and values
        </h2>
        <div className="grid" style={{ rowGap: 48 }} data-reveal="stagger">
          {(
            [
              ["Mission", MISSION.mission],
              ["Vision", MISSION.vision],
              ["Values", MISSION.values],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="sp-4">
              <h3 className="h3">{k}</h3>
              <p style={{ marginTop: 12 }}>{v}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="directors-desk" className="section wrap dark" data-tone="dark" aria-labelledby="c-desk">
        <SectionIndex label="Director’s desk" />
        <h2 id="c-desk" className="sr-only">
          From the Director’s desk
        </h2>
        <Assembly
          className="mb-8"
          cols={1}
          ratio={1280 / 430}
          items={[{ src: "/media/dvpl/director-desk.webp", alt: "The Director’s desk at DVPL", caption: "Director’s Desk", note: "Photo: dvplindia.in" }]}
        />
        <div className="grid">
          <blockquote className="quote c-1-10">
            {LEADERSHIP_MESSAGE.paragraphs.map((p) => (
              <p key={p.slice(0, 20)}>{p}</p>
            ))}
          </blockquote>
          <Signature className="c-1-10 mt-7" />
        </div>
      </section>

      <section id="leadership" className="section wrap" aria-labelledby="c-lead">
        <SectionIndex label="Our team" />
        <h2 id="c-lead" className="h2 mb-8">
          Promoters, directors and the people who run the work.
        </h2>
        <LeadershipDirectory />
      </section>

      <section className="section wrap" aria-labelledby="c-org">
        <SectionIndex label="Organisation" />
        <h2 id="c-org" className="h2 mb-8">
          Four operating divisions.
        </h2>
        <div className="grid" style={{ rowGap: 32 }} data-reveal="stagger">
          {ORG_STRUCTURE.map((d) => (
            <div key={d.name} className="sp-3">
              <h3 className="h3" style={{ marginBottom: 12 }}>
                {d.name}
              </h3>
              <ul>
                {d.units.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="clients" className="section wrap" aria-labelledby="c-clients">
        <SectionIndex label="Our clientele" />
        <h2 id="c-clients" className="h2 mb-8">
          Built for the agencies that build India.
        </h2>
        <ClientGrid />
      </section>

      {FEATURES.credentials && (
        <section className="section wrap" aria-label="Corporate credentials">
          <MetricGrid metrics={CREDENTIALS} />
        </section>
      )}

      <section className="section wrap" aria-labelledby="c-facts">
        <SectionIndex label="Company record" />
        <div className="grid">
          <h2 id="c-facts" className="sr-only">
            Company record
          </h2>
          <div className="c-1-8">
            <Spec
              rows={[
                ["Legal name", COMPANY.legalName],
                ["CIN", COMPANY.cin],
                ["Incorporated", "4 June 2012"],
                ["Type", COMPANY.classification],
                ["Registered office", "Korba, Chhattisgarh"],
                ["Head office", "Dee Vee House, Raipur, Chhattisgarh"],
              ]}
            />
          </div>
          <p className="c-9-13" style={{ alignSelf: "end" }}>
            <Link className="arrow" href="/careers/">
              Work at DVPL
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
