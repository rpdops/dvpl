import Link from "next/link";
import { VidhanSabhaHero } from "@/components/hero/VidhanSabhaHero";
import { DeskMessage } from "@/components/sections/DeskMessage";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { MetricGrid } from "@/components/ui/MetricGrid";
import { TypeHeading } from "@/components/ui/TypeHeading";
import { WindowGrid } from "@/components/ui/WindowGrid";
import { PresenceMap } from "@/components/sections/PresenceMap";
import { ClientGrid } from "@/components/sections/Directory";
import { Signature } from "@/components/sections/Signature";
import { CERTIFICATIONS, LEADERSHIP_MESSAGE, METRICS } from "@/content/company";
import { getProject, PROJECTS } from "@/content/projects";
import { CONTACT, EXECUTION, VERTICALS } from "@/content/site";

/** The home page shows only the first paragraph of the Director's message. */
const DESK_OPENING = LEADERSHIP_MESSAGE.paragraphs.slice(0, 1);

export default function Home() {
  const card = (slug: string) => {
    const p = getProject(slug)!;
    return { src: p.cover!.src, alt: p.cover!.alt, title: p.shortName ?? p.name, note: p.city, href: `/projects/${p.slug}/` };
  };

  return (
    <>
      <VidhanSabhaHero />

      {/* everything after the hero slides up over it */}
      <div className="over">
        <a className="over__tab" href="#since-1989">
          Since 1989
        </a>

        {/* who DVPL is, in one sentence and three photographs */}
        <section id="since-1989" className="section wrap" aria-labelledby="s-intro">
          <SectionIndex label="Dee Vee Projects Limited" />
          <div className="grid">
            <TypeHeading
              id="s-intro"
              className="h2 c-1-10"
              text="Since 1989, DVPL has built legislatures, national institutes, hospitals, highways and homes across 13 states."
            />
            <div className="c-1-6 mt-7 stack-5" data-reveal="up">
              <p className="lead">
                An engineering, procurement and construction company headquartered in Raipur, Chhattisgarh, building for central and state government
                agencies, public-sector undertakings and private clients.
              </p>
              <p>
                <Link className="arrow" href="/company/">
                  About DVPL
                </Link>
              </p>
            </div>
          </div>
          <WindowGrid
            className="mt-9"
            items={[
              { src: "/media/dvpl/dvhouse.webp", alt: "Illustration of Dee Vee House, DVPL head office in Raipur", title: "Dee Vee House, Raipur", note: "Head office" },
              card("iim-sambalpur"),
              card("central-university-of-odisha-koraput-sunabeda"),
            ]}
          />
        </section>

        <section className="section wrap" aria-label="DVPL in numbers">
          <MetricGrid metrics={METRICS} />
        </section>

        <section className="section wrap" aria-labelledby="s-verticals">
          <SectionIndex label="Three businesses" />
          <h2 id="s-verticals" className="sr-only">
            Business verticals
          </h2>
          <div data-reveal="stagger">
            {VERTICALS.map((v) => (
              <Link key={v.id} href={v.href} className="vrow">
                <span className="vrow__n">{v.index}</span>
                <span className="vrow__name">{v.name}</span>
                <span className="vrow__text">{v.line}</span>
                <span className="vrow__img">
                  <img src={v.image} alt={v.imageAlt} loading="lazy" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section wrap" aria-labelledby="s-landmarks">
          <SectionIndex label="Landmark projects" />
          <div className="grid">
            <h2 id="s-landmarks" className="h2 c-1-8" data-reveal="mask">
              Buildings the public uses every day.
            </h2>
          </div>
          <WindowGrid
            className="mt-8"
            items={[
              { ...card("chhattisgarh-vidhan-sabha"), title: "Chhattisgarh Vidhan Sabha" },
              { ...card("iim-sambalpur"), src: "/media/dvpl/greenratedProjects/greenrated3.webp", alt: "IIM Sambalpur academic block" },
              card("civil-aviation-research-organisation"),
              card("all-india-institute-of-ayurveda"),
              card("ignca-janpath"),
              card("parliament-complex-external-areas"),
            ]}
          />
          <p className="mt-8" data-reveal="up">
            <Link className="btn" href="/projects/">
              All {PROJECTS.length} projects
            </Link>
          </p>
        </section>

        <section id="presence" className="section wrap dark" data-tone="dark" aria-labelledby="s-presence">
          <SectionIndex label="Our presence" />
          <div className="grid mb-8">
            <h2 id="s-presence" className="h2 c-1-8" data-reveal="mask">
              From Delhi to Goa, Hyderabad to Odisha.
            </h2>
          </div>
          <PresenceMap />
        </section>

        <section id="clients" className="section wrap" aria-labelledby="s-clients">
          <SectionIndex label="Our clientele" />
          <div className="grid mb-8">
            <h2 id="s-clients" className="h2 c-1-8" data-reveal="mask">
              Built for the agencies that build India.
            </h2>
          </div>
          <ClientGrid />
        </section>

        <section className="section wrap" aria-labelledby="s-exec">
          <SectionIndex label="How DVPL works" />
          <div className="grid">
            <h2 id="s-exec" className="h2 c-1-8" data-reveal="mask">
              One organisation from tender to handover.
            </h2>
          </div>
          <ol className="steps mt-8" data-reveal="stagger">
            {EXECUTION.map((s) => (
              <li className="step" key={s.step}>
                <span className="step__n">{s.step}</span>
                <h3 className="step__name">{s.name}</h3>
                <p className="step__text">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="certline mt-8" data-reveal="up">
            <p>{CERTIFICATIONS.map((c) => c.code).join(" · ")} · GRIHA and ASSOCHAM rated buildings</p>
            <Link className="arrow" href="/quality/">
              Quality and safety
            </Link>
          </div>
        </section>

        <section className="section wrap desk-section" aria-labelledby="s-people">
          <h2 id="s-people" className="sr-only">
            From the Director’s desk
          </h2>
          <DeskMessage paragraphs={DESK_OPENING}>
            <Signature className="desk__by">
              <Link className="arrow" href="/company/#directors-desk">
                Read the full message
              </Link>
            </Signature>
          </DeskMessage>
        </section>

        <section className="section wrap dark" data-tone="dark" aria-labelledby="s-contact">
          <div className="grid">
            <h2 id="s-contact" className="h1 c-1-8" data-reveal="mask">
              Start a project with DVPL.
            </h2>
            <div className="c-9-13 stack-5" style={{ alignSelf: "end" }} data-reveal="up">
              <a className="btn btn--solid" href={`mailto:${CONTACT.general}`}>
                {CONTACT.general}
              </a>
              <Link className="btn" href="/contact/">
                Offices and enquiries
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
