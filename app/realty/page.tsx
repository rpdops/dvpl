import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Figure } from "@/components/ui/Figure";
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
      <section className="section wrap" aria-labelledby="r-evaraa">
        <SectionIndex n="01" label="Flagship" aside={f.location} />
        <div className="grid" style={{ rowGap: 32 }}>
          <div className="c-1-9">
            <Figure image={{ src: f.images[0], alt: "Evaraa by Dee Vee, illustrative render", credit: "DVPL", note: "Illustrative render" }} ratio="wide" priority />
          </div>
          <div className="c-10-13">
            <h2 id="r-evaraa" className="h2">
              {f.name}
            </h2>
            <div className="mt-6">
              <Spec
                rows={[
                  ["Developer", "Dee Vee Projects Limited"],
                  ["Location", f.location],
                  ["RERA reg. no.", f.rera],
                  ["Amenities", f.amenities.join(", ")],
                ]}
              />
            </div>
            <p className="small muted mt-5">{f.note} Prices, configurations and possession dates are available from the sales team.</p>
          </div>
          {f.images.slice(1).map((src) => (
            <div key={src} className="sp-6">
              <Figure image={{ src, alt: "Evaraa, illustrative render", credit: "DVPL", note: "Illustrative render" }} />
            </div>
          ))}
        </div>
      </section>
      <section className="section wrap concrete" aria-labelledby="r-next">
        <SectionIndex n="02" label="Pipeline" />
        <h2 id="r-next" className="h2" style={{ marginBottom: 48 }}>
          Next developments
        </h2>
        <div className="grid" style={{ rowGap: 32 }}>
          {REALTY.pipeline.map((p) => (
            <div key={p.name} className="rule-top sp-4">
              <p className="mono muted">{p.location}</p>
              <h3 className="h3" style={{ margin: "24px 0 8px" }}>
                {p.name}
              </h3>
              <p className="small muted">{p.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="section wrap" aria-labelledby="r-contact">
        <SectionIndex n="03" label="Sales" />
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
            <p className="small muted">The brochure request form on the live site posts to DVPL’s lead system; it needs connecting here before launch.</p>
          </div>
        </div>
      </section>
    </>
  );
}
