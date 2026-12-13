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
        <SectionIndex n="01" label="Working at DVPL" />
        <div className="grid">
          <h2 id="k-life" className="h2 c-1-6">
            “To win in the marketplace, we first win in the workplace.”
          </h2>
          <div className="c-7-13 body">
            <p className="lead">
              We believe extraordinary outcomes come from people who take ownership and push boundaries. DVPL gives its teams the knowledge, trust and
              opportunity to lead complex projects.
            </p>
            <p className="muted">Teams span engineering and construction, finance and accounts, HR and administration, and top management.</p>
          </div>
        </div>
      </section>
      <section id="recognition" className="section wrap concrete" aria-labelledby="k-rec">
        <SectionIndex n="02" label="Reward & recognition policy" />
        <div className="grid">
          <div className="c-1-5">
            <h2 id="k-rec" className="h2">
              Recognition
            </h2>
            <p className="muted mt-5">Employees who show exceptional performance, innovation and dedication are recognised every year, across every site.</p>
          </div>
          <table className="doctable c-6-13">
            <caption className="sr-only">Recent awards</caption>
            <thead>
              <tr>
                <th scope="col">Award</th>
                <th scope="col">Recipient</th>
              </tr>
            </thead>
            <tbody>
              {RECOGNITION.map((r) => (
                <tr key={r.name}>
                  <td style={{ whiteSpace: "normal" }}>{r.award}</td>
                  <td>
                    {r.name}
                    <br />
                    <span className="small muted">{r.location}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="section wrap" aria-labelledby="k-apply">
        <SectionIndex n="03" label="Opportunities" />
        <div className="grid">
          <h2 id="k-apply" className="h1 c-1-7">
            How to apply
          </h2>
          <div className="c-8-13" style={{ alignSelf: "end" }}>
            <ol className="stack-4">
              {["Send your CV and the role or discipline you are applying for.", "HR reviews applications against open site and head-office positions.", "Shortlisted candidates are contacted for interview."].map((s, i) => (
                <li key={i} className="rule-top" style={{ display: "grid", gridTemplateColumns: "3em 1fr" }}>
                  <span className="mono muted">{String(i + 1).padStart(2, "0")}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <a className="btn btn--solid mt-6" href={`mailto:${CONTACT.careers}`}>
              {CONTACT.careers}
            </a>
            <p className="small muted mt-5">Open positions are not listed in this concept; a jobs feed or CMS listing needs connecting.</p>
          </div>
        </div>
      </section>
    </>
  );
}
