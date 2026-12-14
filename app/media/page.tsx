import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { MediaArchive } from "@/components/sections/Directory";
import { Assembly } from "@/components/ui/Assembly";
import { PROJECTS } from "@/content/projects";

export const metadata: Metadata = { title: "Media", description: "News, milestones, awards and the DVPL project gallery." };

export default function MediaPage() {
  const images = PROJECTS.flatMap((p) => [p.cover, ...(p.gallery ?? [])].filter(Boolean).map((img) => ({ img: img!, p })));

  return (
    <>
      <PageHead crumb="Media" title="Media" lead="Milestones, inaugurations, awards and a photographic record of DVPL projects." />
      <section id="events" className="section wrap" aria-labelledby="md-arch">
        <SectionIndex label="Events" />
        <h2 id="md-arch" className="h2 mb-8">
          The new Chhattisgarh Vidhan Sabha is inaugurated.
        </h2>
        <Assembly
          ratio={4 / 3}
          items={[
            { src: "/media/dvpl/events/1000014731.webp", alt: "The Prime Minister arriving at the inauguration of the new Chhattisgarh Vidhan Sabha building", caption: "Inauguration, 1 November 2025", note: "Photo: DVPL" },
            { src: "/media/dvpl/events/1000014733.webp", alt: "Members gathered in the new assembly chamber under its leaf-pattern ceiling", caption: "The new assembly chamber", note: "Photo: DVPL" },
          ]}
        />
        <div className="mt-9">
          <MediaArchive />
        </div>
      </section>
      <section id="gallery" className="section wrap" aria-labelledby="md-gal">
        <SectionIndex label="Gallery" />
        <h2 id="md-gal" className="h2 mb-8">
          {images.length} photographs from DVPL sites.
        </h2>
        <Assembly
          cols={4}
          ratio={4 / 3}
          items={images.map(({ img, p }) => ({
            src: img.src,
            alt: img.alt,
            caption: p.shortName ?? p.name,
            note: p.city,
            href: `/projects/${p.slug}/`,
          }))}
        />
      </section>
    </>
  );
}
