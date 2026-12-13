import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { Spec } from "@/components/ui/Spec";
import { REALTY } from "@/content/site";

export const metadata: Metadata = { title: "Realty", description: "DVPL Realty: Evaraa and upcoming developments in Naya Raipur, Raipur and Satna." };

export default function RealtyPage() {
  const f = REALTY.flagship;
  return (
    <>
      <PageHead
        crumb="Realty"
        title="DVPL Realty"
        lead="After more than three decades building for the nation, DVPL builds homes. Evaraa in Naya Raipur is the first of its developments."
      />
      <section id="evaraa" className="section wrap" aria-labelledby="r-evaraa">
        <SectionIndex label="Evaraa" />
        <div className="grid">
          <h2 id="r-evaraa" className="h2 c-1-8">
            {f.name}, {f.location}.
          </h2>
        </div>
        <Assembly
          className="mt-8"
          items={[
            { src: f.images[0], alt: "Evaraa by Dee Vee, illustrative render", caption: "Evaraa", note: "Illustrative render, DVPL", col: "1 / span 8", ratio: 16 / 9, from: "left" },
            { src: f.images[1], alt: "Evaraa, illustrative render", caption: "Evaraa", note: "Illustrative render, DVPL", col: "9 / span 4", ratio: 3 / 4, offset: 10, from: "top" },
            { src: f.images[2], alt: "Evaraa, illustrative render", caption: "Evaraa", note: "Illustrative render, DVPL", col: "4 / span 5", ratio: 3 / 2, from: "bottom" },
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
      </section>
      <section className="section wrap concrete" aria-labelledby="r-next">
        <SectionIndex label="Pipeline" />
        <h2 id="r-next" className="h2 mb-8">
          Next developments
        </h2>
        <div className="grid" style={{ rowGap: 32 }}>
          {REALTY.pipeline.map((p) => (
            <div key={p.name} id={p.name === "31 Marina" ? "marina" : undefined} className="rule-top sp-4">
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
