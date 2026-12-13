import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Figure } from "@/components/ui/Figure";
import { CertificationList, GreenRatings } from "@/components/sections/Directory";
import { POLICIES } from "@/content/company";

export const metadata: Metadata = { title: "Quality, health, safety & environment", description: "DVPL’s ISO management systems, HSE policy, green-rated projects and community work." };

const Policy = ({ n, title, items }: { n: string; title: string; items: string[] }) => (
  <section className="section wrap" aria-labelledby={`q-${n}`}>
    <SectionIndex n={n} label={title} />
    <div className="grid">
      <h2 id={`q-${n}`} className="h2 c-1-5">
        {title}
      </h2>
      <ol className="c-6-13">
        {items.map((t, i) => (
          <li key={i} className="rule-top" style={{ display: "grid", gridTemplateColumns: "3em 1fr", padding: "16px 0 24px" }}>
            <span className="mono muted">{`${n}.${i + 1}`}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export default function QualityPage() {
  return (
    <>
      <PageHead
        crumb="Quality & HSE"
        title="Quality, health, safety and environment"
        lead="Four ISO management systems, an in-house civil laboratory for project quality control, and an HSE policy applied at every site."
      />
      <section className="section wrap" aria-labelledby="q-cert">
        <SectionIndex n="01" label="Certifications" />
        <div className="grid" style={{ rowGap: 48 }}>
          <h2 id="q-cert" className="h2 c-1-5">
            Management systems
          </h2>
          <div className="c-6-13 stack-6">
            <CertificationList />
            <p className="small muted">Certificate copies, scopes and validity dates are to be supplied by DVPL for the download centre.</p>
          </div>
          <h2 className="h2 c-1-5">Green-rated buildings</h2>
          <div className="c-6-13">
            <GreenRatings />
          </div>
        </div>
      </section>
      <Policy n="02" title="Quality policy" items={POLICIES.quality} />
      <section className="wrap">
        <Figure image={{ src: "/media/dvpl/hse.webp", alt: "Health, safety and environment at a DVPL site", credit: "DVPL" }} ratio="wide" />
      </section>
      <Policy n="03" title="Health, safety & environment" items={POLICIES.hse} />
      <Policy n="04" title="Community responsibility" items={POLICIES.csr} />
    </>
  );
}
