import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { PROJECTS } from "@/content/projects";
import { SOURCES } from "@/content/sources";

export const metadata: Metadata = { title: "About this concept", description: "What this proposal is, how it was made, and what DVPL needs to confirm." };

/** Every route on the live site, and where its content lives here. */
const PARITY: [string, string, string][] = [
  ["/home", "Home: hero, intro, counters, latest and green-rated projects, clients", "/"],
  ["/about", "About us: timeline, mission, vision, values", "/company/"],
  ["/dirdesk", "Director’s desk message", "/company/#directors-desk"],
  ["/whatbuild, /services", "We build: ten service areas", "/infrastructure/#we-build"],
  ["/ourteam", "Promoters, directors, presidents, VPs, key personnel", "/company/#leadership"],
  ["/ourmaps", "Presence map: completed and ongoing by city", "Home #presence: India map, select a city to see its projects"],
  ["/ourclients", "Client logo wall", "Home · /company/#clients (the same 12 logos, plus 7 clients by name)"],
  ["/insproject", "Infra vertical", "/infrastructure/"],
  ["/realestate", "Evaraa, brochure form, RERA", "/realty/ (form integration pending)"],
  ["/realestatemarina", "31 Marina", "/realty/#marina"],
  ["/mining", "Putulpani iron ore block", "/mining/"],
  ["/completedproject, /ongoingproject, /project", "Filterable project galleries", "/projects/ (search + sector, state, status)"],
  ["/gallery", "Photo gallery by category", "/media/#gallery · project pages"],
  ["/certification, /achievment", "ISO, green ratings, appreciation letters", "/media/#achievements (awards, green ratings), /quality/#certifications (ISO)"],
  ["/policy", "Quality, HSE and CSR policy", "/quality/#policy"],
  ["/events", "Events", "/media/#events (inauguration photographs + archive)"],
  ["/jointeam", "Life at DVPL", "/careers/"],
  ["/rewardplicy", "Reward and recognition", "/careers/#recognition"],
  ["/explorecarrier", "Opportunities", "/careers/#opportunities (jobs feed pending)"],
  ["/testimonial", "Testimonials", "Not migrated: no attributable testimonials supplied"],
  ["/contact", "Contact form and offices", "/contact/ (form not connected)"],
  ["Footer: terms, privacy", "Legal text", "/legal/"],
  ["/DB/profile.pdf", "Company profile download", "/downloads/"],
];

export default function ConceptPage() {
  const byStatus = PROJECTS.reduce<Record<string, number>>((a, p) => ((a[p.verification] = (a[p.verification] ?? 0) + 1), a), {});
  const credited = PROJECTS.filter((p) => p.cover?.sourceUrl);
  return (
    <>
      <PageHead
        crumb="About this concept"
        title="A proposal, not the official site."
        lead="VOINA prepared this speculative redesign of dvplindia.in as an unsolicited proposal to Dee Vee Projects Limited. It is not affiliated with or endorsed by DVPL, is not indexed by search engines, and its forms send nothing."
      />

      <section className="section wrap" aria-labelledby="k-model">
        <SectionIndex label="The hero model" />
        <div className="grid" style={{ rowGap: 32 }}>
          <h2 id="k-model" className="h2 c-1-6">
            The Vidhan Sabha, drawn in light.
          </h2>
          <div className="c-7-13 body">
            <p>
              The opening point cloud is generated in code from up to about 120,000 points sampled on mathematical surfaces: no 3D file is downloaded. It
              begins as a plan seen from high above, then the camera flies down to eye level and on to the main gate as you scroll, the way a drawing
              becomes a building, ending on the statue of Atal Bihari Vajpayee unveiled at the inauguration. The gate and the statue&rsquo;s position are
              inferred.
            </p>
            <p>
              It is an architectural approximation. The front elevation, dome positions, portico column counts and storey heights were read from photographs.
              The three-wing programme comes from official descriptions. The plan depth, courtyards and rear chamber volume are inferred, because no roof plan
              has been published.
            </p>
          </div>
        </div>
      </section>

      <section className="section wrap" aria-labelledby="k-parity">
        <SectionIndex label="Content parity" />
        <h2 id="k-parity" className="h2" style={{ marginBottom: 48 }}>
          Everything on the current site has a place here.
        </h2>
        <table className="doctable">
          <thead>
            <tr>
              <th scope="col">Live route</th>
              <th scope="col">Content</th>
              <th scope="col">In this concept</th>
            </tr>
          </thead>
          <tbody>
            {PARITY.map(([a, b, c]) => (
              <tr key={a}>
                <td className="mono" style={{ fontWeight: 400 }}>
                  {a}
                </td>
                <td>{b}</td>
                <td className="small">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="section wrap" aria-labelledby="k-verify">
        <SectionIndex label="For DVPL to confirm" />
        <div className="grid" style={{ rowGap: 32 }}>
          <h2 id="k-verify" className="h2 c-1-6">
            Nothing here is invented. Some of it is unconfirmed.
          </h2>
          <ul className="c-7-13 stack-4">
            <li className="rule-top">Founding year: the site and profile say 1989; a CRISIL report says 1980.</li>
            <li className="rule-top">The Vidhan Sabha is inaugurated (1 Nov 2025) but still listed as ongoing on dvplindia.in; DVPL’s exact scope is to be stated.</li>
            <li className="rule-top">Board titles: profile and registry classifications differ; no titles are shown beyond those published.</li>
            <li className="rule-top">CRISIL financials are built into the content layer but switched off until approved.</li>
            <li className="rule-top">
              Project photographs are DVPL’s own, at the low resolution of the current site; originals are needed. {credited.length} sites with no DVPL
              photograph show a freely licensed photograph of the facility (credits below); {PROJECTS.filter((p) => !p.cover).length} still have none.
            </li>
            <li className="rule-top">Photo credits are listed here only, not under each picture; statuses not yet confirmed are left blank on the site.</li>
            <li className="rule-top">
              Project records: {byStatus["verified-official"] ?? 0} from the live site, {byStatus["historical-profile"] ?? 0} from the company profile only,{" "}
              {byStatus["client-approval"] ?? 0} awaiting approval.
            </li>
          </ul>
        </div>
      </section>

      <section className="section wrap" aria-labelledby="k-src">
        <SectionIndex label="Sources" />
        <h2 id="k-src" className="sr-only">
          Sources
        </h2>
        <ul className="stack-4">
          {Object.values(SOURCES).map((s) => (
            <li key={s.id} className="rule-top small">
              {s.url ? (
                <a className="link" href={s.url} rel="noopener">
                  {s.label}
                </a>
              ) : (
                s.label
              )}
              <span className="mono muted"> · accessed {s.accessed}</span>
            </li>
          ))}
        </ul>
        <p className="small mt-7">Photo credits:</p>
        <ul className="stack-2 mt-5">
          {credited.map((p) => (
            <li key={p.slug} className="small">
              {p.shortName ?? p.name}:{" "}
              <a className="link" href={p.cover!.sourceUrl} rel="noopener">
                {p.cover!.credit}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-7">
          <Link className="btn" href="/">
            Back to the concept
          </Link>
        </p>
      </section>
    </>
  );
}
