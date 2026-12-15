import type { Metadata } from "next";
import Link from "next/link";
import { OpeningDoors } from "@/components/sections/OpeningDoors";
import { PhotoGallery } from "@/components/sections/PhotoGallery";
import { GreenRatings } from "@/components/sections/Directory";
import { SectionIndex } from "@/components/ui/SectionIndex";
import { PROJECTS, SECTOR_LABEL } from "@/content/projects";
import { CONTACT, MEDIA } from "@/content/site";

export const metadata: Metadata = { title: "Media", description: "News, milestones, awards and the DVPL project gallery." };

const fmtDate = (d: string) => (d.length === 4 ? d : new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }));

export default function MediaPage() {
  const [lead, ...news] = MEDIA;
  // one picture of every project first, then the extra ones; none shown twice
  const seen = new Set<string>();
  const photos = [...PROJECTS.map((p) => ({ p, pics: [p.cover] })), ...PROJECTS.map((p) => ({ p, pics: p.gallery ?? [] }))].flatMap(({ p, pics }) =>
    pics.flatMap((i) => {
      if (!i || seen.has(i.src)) return [];
      seen.add(i.src);
      return [{ src: i.src, alt: i.alt, note: i.note, title: p.shortName ?? p.name, city: p.city, href: `/projects/${p.slug}/`, group: SECTOR_LABEL[p.sector] }];
    }),
  );

  return (
    <>
      {/* front page: the biggest story, on the first screen */}
      <header className="front wrap">
        <div className="front__say">
          <h1 className="front__page">Media</h1>
          <div>
            <p className="front__date">{fmtDate(lead.date)}</p>
            <h2 className="front__title">{lead.title}</h2>
            <p className="lead">{lead.text}</p>
            <Link className="arrow" href={lead.href!}>
              See the building
            </Link>
          </div>
        </div>
        <figure className="front__photo">
          <img src="/media/dvpl/events/1000014731.webp" alt="The Prime Minister arriving at the inauguration of the new Chhattisgarh Vidhan Sabha building" />
        </figure>
      </header>

      <section id="events" className="dark" data-tone="dark" aria-label="Inside the new Vidhan Sabha">
        <OpeningDoors
          outside={{
            src: "/media/dvpl/gallery/nvs.webp",
            alt: "Front elevation of the new Chhattisgarh Vidhan Sabha during construction",
            caption: "The front, during construction",
          }}
          inside={{
            src: "/media/dvpl/events/1000014733.webp",
            alt: "Members gathered in the new assembly chamber under its leaf-pattern ceiling",
            caption: "Inside the new assembly chamber",
          }}
        />
      </section>

      <section id="achievements" className="section wrap" aria-labelledby="md-news">
        <SectionIndex label="Achievements" />
        <h2 id="md-news" className="h2 mb-8">
          Milestones and awards.
        </h2>
        <ul className="news" data-reveal="stagger">
          {news.map((m) => {
            const body = (
              <>
                <div className="news__pic">{m.image ? <img src={m.image.src} alt={m.image.alt} loading="lazy" /> : <p>{m.figure}</p>}</div>
                <p className="news__date">
                  {fmtDate(m.date)} · {m.kind}
                </p>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </>
            );
            return <li key={m.title}>{m.href ? <Link href={m.href}>{body}</Link> : body}</li>;
          })}
        </ul>
        <div className="grid" style={{ marginTop: "clamp(40px, 5vw, 72px)" }}>
          <h3 className="h2 c-1-5">Green-rated buildings</h3>
          <div className="c-6-13 stack-5">
            <GreenRatings />
            <Link className="arrow" href="/quality/#certifications">
              ISO certifications
            </Link>
          </div>
        </div>
      </section>

      <section id="gallery" className="section wrap" aria-labelledby="md-gal">
        <SectionIndex label="Gallery" />
        <h2 id="md-gal" className="h2 mb-8">
          DVPL projects in pictures.
        </h2>
        <PhotoGallery photos={photos} />
      </section>

      <section className="section wrap dark" data-tone="dark" aria-labelledby="md-press">
        <div className="grid">
          <h2 id="md-press" className="h1 c-1-8">
            Writing about DVPL?
          </h2>
          <div className="c-9-13 stack-5" style={{ alignSelf: "end" }}>
            <a className="btn btn--solid" href={`mailto:${CONTACT.general}?subject=Media%20enquiry`}>
              {CONTACT.general}
            </a>
            <Link className="btn" href="/downloads/">
              Company profile and downloads
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
