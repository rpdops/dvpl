import Link from "next/link";
import { VidhanSabhaHero } from "@/components/hero/VidhanSabhaHero";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Figure } from "@/components/ui/Figure";
import { MetricGrid } from "@/components/ui/MetricGrid";
import { Spec } from "@/components/ui/Spec";
import { ProjectCard, Status } from "@/components/projects/ProjectCard";
import { PresenceMap, StateList, presenceByCity } from "@/components/sections/PresenceMap";
import { CertificationList, ClientGrid, GreenRatings, LeadershipDirectory, MediaArchive } from "@/components/sections/Directory";
import { COMPANY, LEADERSHIP_MESSAGE, METRICS } from "@/content/company";
import { getProject, PROJECTS } from "@/content/projects";
import { CAPABILITIES, CONTACT, EXECUTION, OFFICES, VERTICALS } from "@/content/site";

export default function Home() {
  const nvs = getProject("chhattisgarh-vidhan-sabha")!;
  const a = getProject("iim-sambalpur")!;
  const b = getProject("civil-aviation-research-organisation")!;
  const row = ["all-india-institute-of-ayurveda", "ignca-janpath", "central-university-of-odisha-koraput-sunabeda"]
    .map(getProject)
    .filter((p): p is NonNullable<typeof p> => !!p);
  const cities = presenceByCity();

  return (
    <>
      {/* 01 ── architectural hero */}
      <VidhanSabhaHero />

      {/* 02 ── corporate introduction */}
      <section className="section wrap" aria-labelledby="s-intro">
        <SectionIndex n="02" label="Company" aside={`Since ${COMPANY.foundedYear}`} />
        <div className="grid">
          <div className="c-1-8">
            <p className="mono muted">{COMPANY.welcome}</p>
            <h2 id="s-intro" className="h2" style={{ marginTop: 16 }}>
              From M/S Patel Enterprises in 1989 to Dee Vee Projects Limited: legislatures, campuses, hospitals, highways and homes in 13 states.
            </h2>
          </div>
          <div className="c-1-6 mt-8 body">
            <p className="lead">
              DVPL is an engineering, procurement and construction company headquartered in Raipur, Chhattisgarh, building for central and state government
              agencies, public-sector undertakings and private clients.
            </p>
            <p className="muted">
              Its portfolio spans government and institutional buildings, hospitals and medical colleges, educational campuses, roads, railways, water supply,
              housing and recreational spaces, with ISO-certified management systems and GRIHA-rated green buildings. DVPL Realty and a first mining venture
              in Odisha extend the company beyond contracting.
            </p>
            <p style={{ marginTop: 32 }}>
              <Link className="arrow" href="/company/">
                Company overview
              </Link>
            </p>
          </div>
          <div className="c-8-13 mt-8">
            <Figure
              image={{ src: "/media/dvpl/dvhouse.webp", alt: "Illustration of Dee Vee House, DVPL head office in Raipur", credit: "DVPL", note: "Illustration: DVPL" }}
              caption="Dee Vee House, head office, Raipur"
              ratio="tall"
            />
          </div>
        </div>
      </section>

      {/* 03 ── scale in numbers */}
      <section className="section wrap concrete" aria-labelledby="s-scale">
        <SectionIndex n="03" label="Scale" aside="Source: dvplindia.in" />
        <h2 id="s-scale" className="sr-only">
          DVPL in numbers
        </h2>
        <MetricGrid metrics={METRICS} />
      </section>

      {/* 04 ── business verticals */}
      <section className="section wrap" aria-labelledby="s-verticals">
        <SectionIndex n="04" label="Business verticals" aside="3 verticals" />
        <h2 id="s-verticals" className="sr-only">
          Business verticals
        </h2>
        <div>
          {VERTICALS.map((v) => (
            <Link key={v.id} href={v.href} className="vrow">
              <span className="vrow__n">{v.index}</span>
              <span className="vrow__name">{v.name}</span>
              <span className="vrow__text">
                <span>{v.line}</span>
                <br />
                <span className="arrow">Enter {v.name.toLowerCase()}</span>
              </span>
              <span className="vrow__img">
                <img src={v.image} alt={v.imageAlt} loading="lazy" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 05 ── landmark projects */}
      <section className="section wrap" aria-labelledby="s-landmarks" style={{ borderTop: 0, paddingTop: 0 }}>
        <SectionIndex n="05" label="Landmark projects" aside={`${PROJECTS.length} projects on record`} />
        <h2 id="s-landmarks" className="h2 measure" style={{ marginBottom: 64 }}>
          Legislatures, national institutes, hospitals and public buildings.
        </h2>
        <div className="grid landmarks">
          <div className="lm-lead">
            <ProjectCard project={nvs} lead />
          </div>
          <div className="lm-lead-spec">
            <p className="mono muted" style={{ marginBottom: 12 }}>
              {nvs.id} · Featured
            </p>
            <Spec
              rows={[
                ["Project", nvs.name],
                ["Location", `${nvs.city}, ${nvs.state}`],
                ["Programme", "Three wings: secretariat; chamber and Central Hall; ministers’ offices"],
                ["Inaugurated", "1 November 2025"],
                ["Status", <Status key="s" status={nvs.status} />],
              ]}
            />
            <p style={{ marginTop: 24 }}>
              <Link className="arrow" href={`/projects/${nvs.slug}/`}>
                Project record
              </Link>
            </p>
          </div>
          <div className="lm-a">
            <ProjectCard project={a} />
          </div>
          <div className="lm-b">
            <ProjectCard project={b} />
          </div>
          {row.map((p) => (
            <div className="lm-c" key={p.slug}>
              <ProjectCard project={p} />
            </div>
          ))}
        </div>
        <p className="mt-8">
          <Link className="btn" href="/projects/">
            All projects
          </Link>
        </p>
      </section>

      {/* 06 ── engineering & execution */}
      <section className="section wrap concrete" aria-labelledby="s-exec">
        <SectionIndex n="06" label="Engineering & execution" />
        <div className="grid">
          <h2 id="s-exec" className="h2 c-1-7">
            One organisation from tender to handover.
          </h2>
          <p className="c-8-13 lead muted" style={{ alignSelf: "end" }}>
            Tendering, a project management office, central procurement and an in-house civil laboratory sit inside DVPL rather than being bought in.
          </p>
        </div>
        <ol className="steps mt-8">
          {EXECUTION.map((s) => (
            <li className="step" key={s.step}>
              <span className="step__n">{s.step}</span>
              <h3 className="step__name">{s.name}</h3>
              <p className="step__text">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="grid mt-9">
          <p className="mono c-1-4">Sectors of work</p>
          <ul className="caplist c-4-13">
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
        </div>
      </section>

      {/* 07 ── national presence */}
      <section className="section wrap dark" data-tone="dark" aria-labelledby="s-presence">
        <SectionIndex n="07" label="National presence" aside={`${cities.length} cities · ${new Set(cities.map((c) => c.state)).size} states on record`} />
        <div className="grid">
          <div className="c-1-6">
            <h2 id="s-presence" className="h2">
              From Delhi to Goa, Hyderabad to Odisha.
            </h2>
            <p className="lead muted mt-6 measure">
              Every point is a city where DVPL has completed or is building a project. Select one to see its work.
            </p>
            <div className="mt-7">
              <StateList />
            </div>
          </div>
          <div className="c-7-13">
            <PresenceMap />
            <p className="mono muted" style={{ marginTop: 8 }}>
              ■ completed · □ ongoing · city-level positions
            </p>
          </div>
        </div>
      </section>

      {/* 08 ── clientele */}
      <section className="section wrap" aria-labelledby="s-clients">
        <SectionIndex n="08" label="Clientele" aside="Selected clients" />
        <div className="grid" style={{ marginBottom: 48 }}>
          <h2 id="s-clients" className="h2 c-1-7">
            Built for the agencies that build India.
          </h2>
          <p className="c-8-13 muted small" style={{ alignSelf: "end" }}>
            Organisations DVPL has delivered work for. Listing a client describes a contract relationship, not an endorsement.
          </p>
        </div>
        <ClientGrid />
      </section>

      {/* 09 ── quality & HSE */}
      <section className="section wrap concrete" aria-labelledby="s-quality">
        <SectionIndex n="09" label="Quality, health, safety & environment" />
        <div className="grid">
          <div className="c-1-5">
            <h2 id="s-quality" className="h2">
              Certified systems. Rated buildings.
            </h2>
            <p className="muted mt-6">Four ISO management systems and green ratings from GRIHA and ASSOCHAM on delivered campuses and hospitals.</p>
            <p className="mt-6">
              <Link className="arrow" href="/quality/">
                Quality and HSE
              </Link>
            </p>
          </div>
          <div className="c-6-13 stack-6">
            <CertificationList />
            <GreenRatings />
          </div>
        </div>
      </section>

      {/* 10 ── leadership */}
      <section className="section wrap" aria-labelledby="s-people">
        <SectionIndex n="10" label="Leadership" />
        <div className="grid">
          <div className="c-1-7">
            <h2 id="s-people" className="sr-only">
              Leadership
            </h2>
            <blockquote className="quote">
              <p>{LEADERSHIP_MESSAGE.paragraphs[0]}</p>
            </blockquote>
            <p className="mono muted mt-6">
              {LEADERSHIP_MESSAGE.author} · {LEADERSHIP_MESSAGE.onBehalfOf}
            </p>
          </div>
          <div className="c-1-13 mt-8">
            <LeadershipDirectory groups={["promoter", "whole-time-director"]} />
            <p className="mt-6">
              <Link className="arrow" href="/company/#leadership">
                Full leadership
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* 11 ── media */}
      <section className="section wrap concrete" aria-labelledby="s-media">
        <SectionIndex n="11" label="Media & developments" />
        <h2 id="s-media" className="h2" style={{ marginBottom: 48 }}>
          Record
        </h2>
        <MediaArchive limit={4} />
        <p className="mt-6">
          <Link className="arrow" href="/media/">
            Media archive
          </Link>
        </p>
      </section>

      {/* 12 ── contact (footer follows) */}
      <section className="section wrap" aria-labelledby="s-contact">
        <SectionIndex n="12" label="Contact" />
        <div className="grid">
          <h2 id="s-contact" className="h1 c-1-8">
            Start a project with DVPL.
          </h2>
          <div className="c-9-13 stack-5" style={{ alignSelf: "end" }}>
            <a className="btn btn--solid" href={`mailto:${CONTACT.general}`}>
              {CONTACT.general}
            </a>
            <Link className="btn" href="/contact/">
              Offices and enquiries
            </Link>
          </div>
        </div>
        <div className="grid mt-8">
          {OFFICES.map((o, i) => (
            <div key={o.type} className={`${i === 0 ? "c-1-5" : "c-5-11"} rule-top`}>
              <p className="mono muted">{o.type}</p>
              <p style={{ marginTop: 8 }}>
                {o.name}
                <br />
                {o.lines.join(", ")}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
