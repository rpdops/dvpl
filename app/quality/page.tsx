import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { CertificationList, GreenRatings } from "@/components/sections/Directory";
import { POLICIES } from "@/content/company";

export const metadata: Metadata = { title: "Quality, health, safety & environment", description: "DVPL’s ISO management systems, HSE policy, green-rated projects and community work." };

const Policy = ({ n, id, title, items }: { n: string; id?: string; title: string; items: string[] }) => (
  <section id={id} className="section wrap" aria-labelledby={`q-${n}`}>
    <SectionIndex label={title} />
    <div className="grid">
      <h2 id={`q-${n}`} className="h2 c-1-5">
        {title}
      </h2>
      <ol className="c-6-13">
        {items.map((t, i) => (
          <li key={i} className="rule-top" style={{ padding: "16px 0 24px" }}>
            {t}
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
      <section id="achievements" className="section wrap" aria-labelledby="q-cert">
        <SectionIndex label="Achievements" />
        <div className="grid" style={{ rowGap: 48 }}>
          <h2 id="q-cert" className="h2 c-1-5">
            Management systems
          </h2>
          <div className="c-6-13 stack-6">
            <CertificationList />
          </div>
          <h2 className="h2 c-1-5">Green-rated buildings</h2>
          <div className="c-6-13">
            <GreenRatings />
          </div>
        </div>
      </section>
      <section className="wrap" aria-label="Green-rated buildings">
        <Assembly
          items={[
            { src: "/media/dvpl/greenratedProjects/greenrated2.webp", alt: "Civil Aviation Research Organisation, Hyderabad", caption: "CARO, Hyderabad", note: "GRIHA 5 star", col: "1 / span 6", ratio: 3 / 2, from: "left", href: "/projects/civil-aviation-research-organisation/" },
            { src: "/media/dvpl/greenratedProjects/greenrated3.webp", alt: "IIM Sambalpur", caption: "IIM Sambalpur", note: "GRIHA 4 star", col: "8 / span 5", ratio: 4 / 5, offset: 8, from: "top", href: "/projects/iim-sambalpur/" },
            { src: "/media/dvpl/greenratedProjects/greenrated4.webp", alt: "ESIC Hospital, Indore", caption: "ESIC Hospital, Indore", note: "GRIHA 3 star", col: "3 / span 4", ratio: 1, from: "bottom", href: "/projects/esic-hospital-indore/" },
          ]}
        />
      </section>
      <Policy n="02" id="policy" title="Quality policy" items={POLICIES.quality} />
      <Policy n="03" title="Health, safety & environment" items={POLICIES.hse} />
      <Policy n="04" title="Community responsibility" items={POLICIES.csr} />
    </>
  );
}
