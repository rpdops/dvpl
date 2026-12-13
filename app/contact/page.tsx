import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { ContactForm } from "@/components/sections/ContactForm";
import { CONTACT, OFFICES, REALTY } from "@/content/site";

export const metadata: Metadata = { title: "Contact", description: "DVPL head office, registered office and enquiry contacts." };

export default function ContactPage() {
  const routes = [
    ["General & business development", CONTACT.general],
    ["Careers", CONTACT.careers],
    ["Realty sales", CONTACT.realty],
  ];
  return (
    <>
      <PageHead crumb="Contact" title="Contact" lead={`Offices are open ${CONTACT.hours.toLowerCase()}.`} />
      <section className="section wrap" aria-labelledby="ct-off">
        <SectionIndex n="01" label="Offices" />
        <h2 id="ct-off" className="sr-only">
          Offices
        </h2>
        <div className="grid" style={{ rowGap: 32 }}>
          {OFFICES.map((o, i) => (
            <div key={o.type} className={`${i === 0 ? "c-1-7" : "c-7-13"} rule-top`}>
              <p className="mono muted">{o.type}</p>
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>
                {o.name}
              </h3>
              <address style={{ fontStyle: "normal" }}>
                {o.lines.map((l) => (
                  <span key={l}>
                    {l}
                    <br />
                  </span>
                ))}
              </address>
            </div>
          ))}
        </div>
      </section>
      <section className="section wrap concrete" aria-labelledby="ct-routes">
        <SectionIndex n="02" label="Enquiries" />
        <div className="grid" style={{ rowGap: 48 }}>
          <div className="c-1-5">
            <h2 id="ct-routes" className="h2">
              Write to the right desk.
            </h2>
            <dl className="spec mt-6">
              {routes.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    <a className="link" href={`mailto:${v}`}>
                      {v}
                    </a>
                  </dd>
                </div>
              ))}
              <div>
                <dt>Realty phones</dt>
                <dd>{REALTY.contact.phones.join(", ")}</dd>
              </div>
            </dl>
            <p className="small muted mt-5">Vendors and subcontractors: use the form or the general address until a dedicated route is confirmed.</p>
          </div>
          <div className="c-6-13">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
