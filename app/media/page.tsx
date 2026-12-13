import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { MediaArchive } from "@/components/sections/Directory";
import { PROJECTS } from "@/content/projects";

export const metadata: Metadata = { title: "Media", description: "News, milestones, awards and the DVPL project gallery." };

export default function MediaPage() {
  const images = PROJECTS.flatMap((p) => [p.cover, ...(p.gallery ?? [])].filter(Boolean).map((img) => ({ img: img!, p })));
  return (
    <>
      <PageHead crumb="Media" title="Media" lead="Milestones, inaugurations, awards and a photographic record of DVPL projects." />
      <section className="section wrap" aria-labelledby="md-arch">
        <SectionIndex n="01" label="Archive" />
        <h2 id="md-arch" className="sr-only">
          Archive
        </h2>
        <MediaArchive />
        <p className="small muted mt-6">Press coverage and event photographs from the live site’s Events page are to be supplied with dates before they are listed.</p>
      </section>
      <section className="section wrap concrete" aria-labelledby="md-gal">
        <SectionIndex n="02" label="Gallery" aside={`${images.length} photographs`} />
        <h2 id="md-gal" className="sr-only">
          Gallery
        </h2>
        <ul className="results">
          {images.map(({ img, p }) => (
            <li key={img.src + p.slug}>
              <Link href={`/projects/${p.slug}/`} className="pcard">
                <div className="pcard__img">
                  <img src={img.src} alt={img.alt} loading="lazy" />
                </div>
                <p className="mono muted" style={{ marginTop: 8 }}>
                  {p.shortName ?? p.name} · {p.city}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
