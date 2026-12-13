import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { MetricGrid } from "@/components/ui/MetricGrid";
import { Spec } from "@/components/ui/Spec";
import { ClientGrid, LeadershipDirectory } from "@/components/sections/Directory";
import { COMPANY, CREDENTIALS, FEATURES, LEADERSHIP_MESSAGE, METRICS, MISSION, ORG_STRUCTURE, TIMELINE } from "@/content/company";

export const metadata: Metadata = { title: "Company", description: "History, leadership and organisation of Dee Vee Projects Limited." };

export default function CompanyPage() {
  return (
    <>
      <PageHead
        crumb="Company"
        title="Built in Chhattisgarh. Building across India."
        lead="Dee Vee Projects Limited grew from M/S Patel Enterprises, founded in 1989 by Shri Nanji Bhai Patel, into an EPC company working in 13 states for central and state government, public-sector and private clients."
      />

      <section className="section wrap" aria-labelledby="c-facts">
        <SectionIndex n="01" label="Company record" />
        <div className="grid">
          <h2 id="c-facts" className="sr-only">
            Company record
          </h2>
          <div className="c-1-7">
            <Spec
              rows={[
                ["Legal name", COMPANY.legalName],
                ["CIN", COMPANY.cin],
                ["Incorporated", "4 June 2012"],
                ["Type", COMPANY.classification],
                ["Registered office", "Korba, Chhattisgarh"],
                ["Head office", "Dee Vee House, Raipur, Chhattisgarh"],
                ["Motto", COMPANY.motto],
              ]}
            />
          </div>
          <p className="c-8-13 muted small" style={{ alignSelf: "end" }}>
            DVPL is privately owned. It builds for government departments and public-sector organisations as a contractor; those clients are not its owners.
          </p>
        </div>
      </section>

      <section className="section wrap concrete" aria-labelledby="c-history">
        <SectionIndex n="02" label="History" />
        <h2 id="c-history" className="h2" style={{ marginBottom: 48 }}>
          From Patel Enterprises to Dee Vee Projects.
        </h2>
        <ol className="steps steps--4">
          {TIMELINE.map((t) => (
            <li className="step" key={t.title}>
              <span className="metric__value" style={{ fontSize: "clamp(2.4rem,4vw,4rem)" }}>
                {t.year}
              </span>
              <h3 className="step__name" style={{ marginTop: 24 }}>
                {t.title}
              </h3>
              <p className="step__text">{t.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section wrap" aria-labelledby="c-mission">
        <SectionIndex n="03" label="Mission, vision, values" />
        <h2 id="c-mission" className="sr-only">
          Mission, vision and values
        </h2>
        <div className="grid" style={{ rowGap: 48 }}>
          {(
            [
              ["Mission", MISSION.mission],
              ["Vision", MISSION.vision],
              ["Values", MISSION.values],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="rule-top sp-4">
              <h3 className="h3">{k}</h3>
              <p className="muted" style={{ marginTop: 12 }}>
                {v}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="section wrap concrete" aria-labelledby="c-scale">
        <SectionIndex n="04" label="Scale" />
        <h2 id="c-scale" className="sr-only">
          Scale
        </h2>
        <MetricGrid metrics={METRICS} />
        {FEATURES.credentials && (
          <div className="mt-8">
            <h3 className="mono">Corporate credentials</h3>
            <MetricGrid metrics={CREDENTIALS} />
          </div>
        )}
      </section>

      <section id="leadership" className="section wrap" aria-labelledby="c-lead">
        <SectionIndex n="05" label="Leadership" />
        <div className="grid">
          <h2 id="c-lead" className="h2 c-1-5">
            A message from the promoters
          </h2>
          <blockquote className="quote c-6-13">
            {LEADERSHIP_MESSAGE.paragraphs.map((p) => (
              <p key={p.slice(0, 20)}>{p}</p>
            ))}
            <footer className="mono muted mt-6">
              {LEADERSHIP_MESSAGE.author} · {LEADERSHIP_MESSAGE.onBehalfOf}
            </footer>
          </blockquote>
        </div>
        <div className="mt-9">
          <LeadershipDirectory />
        </div>
      </section>

      <section className="section wrap concrete" aria-labelledby="c-org">
        <SectionIndex n="06" label="Organisation" />
        <h2 id="c-org" className="h2" style={{ marginBottom: 48 }}>
          Promoters and directors lead four operating divisions.
        </h2>
        <div className="grid" style={{ rowGap: 32 }}>
          {ORG_STRUCTURE.map((d, i) => (
            <div key={d.name} className="rule-top sp-3">
              <p className="mono muted">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="h3" style={{ margin: "24px 0 12px" }}>
                {d.name}
              </h3>
              <ul className="small">
                {d.units.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="section wrap" aria-labelledby="c-clients">
        <SectionIndex n="07" label="Clientele" />
        <h2 id="c-clients" className="h2" style={{ marginBottom: 48 }}>
          Clients
        </h2>
        <ClientGrid />
        <p className="mt-7">
          <Link className="arrow" href="/careers/">
            People and culture
          </Link>
        </p>
      </section>
    </>
  );
}
