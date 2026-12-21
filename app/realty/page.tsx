import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { Spec } from "@/components/ui/Spec";
import { REALTY } from "@/content/site";

export const metadata: Metadata = { title: "Realty", description: "DVPL Realty: Evaraa and upcoming developments in Naya Raipur, Raipur and Satna." };

export default function RealtyPage() {
  const f = REALTY.flagship;
  const m = REALTY.marina;
  const renders = m.images.map((i) => ({ ...i, note: "Artist’s impression" }));
  return (
    <>
      <PageHead
        crumb="Realty"
        title="DVPL Realty"
        lead="After more than three decades building for the nation, DVPL builds homes. Evaraa in Naya Raipur is the first of its developments."
      />
      <section id="evaraa" className="section wrap dark" data-tone="dark" aria-labelledby="r-evaraa">
        <SectionIndex label="Evaraa" />
        <div className="estate">
          <img className="estate__logo estate__logo--evaraa" src={f.logo.src} alt={f.logo.alt} />
          <h2 id="r-evaraa" className="h2">
            {f.name}, {f.location}.
          </h2>
        </div>
        <Assembly
          className="mt-8"
          items={[
            { src: f.images[0], alt: "Evaraa by Dee Vee, illustrative render", caption: "Evaraa", note: "Illustrative render" },
            { src: f.images[1], alt: "Evaraa, illustrative render", caption: "Evaraa", note: "Illustrative render" },
            { src: f.images[2], alt: "Evaraa, illustrative render", caption: "Evaraa", note: "Illustrative render" },
          ]}
        />
        <div className="grid mt-9">
          <div className="c-1-8">
            <Spec
              rows={[
                ["Developer", "Dee Vee Projects Limited"],
                ["Location", f.location],
                ["RERA reg. no.", f.rera],
                ["Amenities", f.amenities.join(", ")],
              ]}
            />
          </div>
          <p className="c-9-13" style={{ alignSelf: "end" }}>
            {f.note} Prices, configurations and possession dates are available from the sales team.
          </p>
        </div>
        <div className="grid mt-8">
          <div className="c-1-13">
            <Link className="btn btn--solid" href="/realty/evaraa/">
              Explore Evaraa: pick a floor, step inside a home
            </Link>
          </div>
        </div>
      </section>
      <section id="marina" className="section wrap" aria-labelledby="r-marina">
        <SectionIndex label="31 Marina" />
        <div className="estate">
          <img className="estate__logo estate__logo--marina" src={m.logo.src} alt={m.logo.alt} />
          <div className="stack-5">
            <h2 id="r-marina" className="h2">
              {m.name}, {m.location}.
            </h2>
            <p className="lead">{m.text}</p>
          </div>
        </div>
        <Assembly className="mt-8" cols={1} ratio={2.1} items={renders.slice(0, 1)} />
        <Assembly className="mt-6" items={renders.slice(1)} />
        <div className="grid mt-9">
          <div className="c-1-8">
            <Spec
              rows={[
                ["Developer", "Dee Vee Projects Limited"],
                ["Location", "Plot R2, Sector 31, Khapri, Nava Raipur Atal Nagar"],
                ["RERA reg. no.", m.rera],
                ["Layout", m.area],
                ["Homes", m.homes],
                ["Completion date", `${m.completion}, as registered`],
              ]}
            />
          </div>
        </div>
      </section>
      <section className="section wrap" aria-labelledby="r-next">
        <SectionIndex label="Pipeline" />
        <h2 id="r-next" className="h2 mb-8">
          Next developments
        </h2>
        <div className="grid" style={{ rowGap: 32 }}>
          {REALTY.pipeline.map((p) => (
            <div key={p.name} className="sp-4">
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>
                {p.name}
              </h3>
              <p>{p.location}</p>
              <p className="muted mt-5">{p.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="section wrap" aria-labelledby="r-contact">
        <SectionIndex label="Sales" />
        <div className="grid">
          <h2 id="r-contact" className="h1 c-1-7">
            Visit, call or write.
          </h2>
          <div className="c-8-13 stack-4" style={{ alignSelf: "end" }}>
            {REALTY.contact.phones.map((ph) => (
              <a key={ph} className="btn" href={`tel:${ph.replace(/\s/g, "")}`}>
                {ph}
              </a>
            ))}
            <a className="btn btn--solid" href={`mailto:${REALTY.contact.email}`}>
              {REALTY.contact.email}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
