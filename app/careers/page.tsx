import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { METRICS, RECOGNITION } from "@/content/company";
import { CONTACT } from "@/content/site";

export const metadata: Metadata = { title: "Careers", description: "Working at Dee Vee Projects Limited: culture, recognition and how to apply." };

export default function CareersPage() {
  const people = METRICS.find((m) => m.id === "people")!;
  return (
    <>
      <PageHead
        crumb="Careers"
        title="Join us in building the nation, and yourself."
        lead={`More than ${people.value.toLocaleString("en-IN")} people work on DVPL teams across head office and project sites. We look for people who take ownership of complex projects.`}
      />
      <section className="section wrap" aria-labelledby="k-life">
        <SectionIndex label="Working at DVPL" />
        <div className="grid">
          <h2 id="k-life" className="h2 c-1-6">
            “To win in the marketplace, we first win in the workplace.”
          </h2>
          <div className="c-7-13 body">
            <p className="lead">
              We believe extraordinary outcomes come from people who take ownership and push boundaries. DVPL gives its teams the knowledge, trust and
              opportunity to lead complex projects.
            </p>
            <p>Teams span engineering and construction, finance and accounts, HR and administration, and top management.</p>
          </div>
        </div>
      </section>
      <section id="recognition" className="section wrap concrete" aria-labelledby="k-rec">
        <SectionIndex label="Reward & recognition policy" />
        <div className="grid">
          <div className="c-1-5">
            <h2 id="k-rec" className="h2">
              Recognition
            </h2>
            <p className="mt-5">Employees who show exceptional performance, innovation and dedication are recognised every year, across every site.</p>
          </div>
          <ul className="awards c-6-13" data-reveal="stagger">
            {RECOGNITION.map((r) => (
              <li key={r.name}>
                <div className="awards__img">
                  <img src={r.photo} alt={r.name} loading="lazy" />
                </div>
                <p className="awards__name">{r.name}</p>
                <p className="muted">{r.award}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="opportunities" className="section wrap" aria-labelledby="k-apply">
        <SectionIndex label="Opportunities" />
        <div className="grid">
          <h2 id="k-apply" className="h1 c-1-7">
            How to apply
          </h2>
          <div className="c-8-13" style={{ alignSelf: "end" }}>
            <ol className="stack-4">
              {["Send your CV and the role or discipline you are applying for.", "HR reviews applications against open site and head-office positions.", "Shortlisted candidates are contacted for interview."].map((s, i) => (
                <li key={i} className="rule-top">
                  {s}
                </li>
              ))}
            </ol>
            <a className="btn btn--solid mt-6" href={`mailto:${CONTACT.careers}`}>
              {CONTACT.careers}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
