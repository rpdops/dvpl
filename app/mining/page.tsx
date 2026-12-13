import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Figure } from "@/components/ui/Figure";
import { Spec } from "@/components/ui/Spec";
import { MINING } from "@/content/site";

export const metadata: Metadata = { title: "Mining", description: "DVPL’s first mining venture: the Putulpani iron ore block near Keonjhar, Odisha." };

export default function MiningPage() {
  return (
    <>
      <PageHead crumb="Mining" title="Putulpani iron ore block" lead={MINING.text[0]} />
      <section className="section wrap" aria-labelledby="m-block">
        <SectionIndex n="01" label="The block" />
        <div className="grid" style={{ rowGap: 32 }}>
          <div className="c-1-6">
            <h2 id="m-block" className="sr-only">
              The block
            </h2>
            <Spec
              rows={[
                ["Block", MINING.name],
                ["Location", MINING.location],
                ["Area", MINING.area],
                ["Mineral", "Iron ore"],
              ]}
            />
            <p className="muted mt-6">{MINING.text[1]}</p>
          </div>
          <div className="c-7-13">
            <Figure image={{ src: MINING.images[0], alt: "Iron ore terrain, Keonjhar district", credit: "DVPL" }} ratio="land" />
          </div>
        </div>
      </section>
    </>
  );
}
