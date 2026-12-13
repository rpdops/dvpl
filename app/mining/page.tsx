import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { Assembly } from "@/components/ui/Assembly";
import { Spec } from "@/components/ui/Spec";
import { MINING } from "@/content/site";

export const metadata: Metadata = { title: "Mining", description: "DVPL’s first mining venture: the Putulpani iron ore block near Keonjhar, Odisha." };

export default function MiningPage() {
  return (
    <>
      <PageHead crumb="Mining" title="Putulpani iron ore block" lead={MINING.text[0]} />
      <section className="section wrap" aria-labelledby="m-block">
        <SectionIndex label="The block" />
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
            <Assembly
              className="asm--nested"
              items={[
                { src: MINING.images[0], alt: "Iron ore terrain, Keonjhar district", caption: "Keonjhar district, Odisha", note: "Photo: DVPL", col: "1 / -1", ratio: 4 / 3, from: "right" },
                ...(MINING.images[1] ? [{ src: MINING.images[1], alt: "Iron ore, Keonjhar region", caption: "Iron ore", note: "Photo: DVPL", col: "3 / -1", ratio: 3 / 2, from: "bottom" as const }] : []),
              ]}
            />
          </div>
        </div>
      </section>
    </>
  );
}
