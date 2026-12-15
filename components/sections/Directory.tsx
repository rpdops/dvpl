import { CERTIFICATIONS, CLIENTS, GREEN_RATINGS } from "@/content/company";
import { getProject } from "@/content/projects";
import { MEDIA } from "@/content/site";
import Link from "next/link";

/**
 * Client marquee: the twelve logos DVPL publishes, in their own colours, on
 * three lines of four drifting left, right, left (paused on hover; three
 * still rows under reduced motion). Each line is drawn four times: twice to
 * fill a screen, and again so the loop has no seam. Only the first is read by
 * screen readers. The other clients follow by name.
 */
export function ClientGrid() {
  const logos = CLIENTS.filter((c) => c.logo);
  const names = CLIENTS.filter((c) => !c.logo);
  const per = Math.ceil(logos.length / 3);
  const lines = [0, 1, 2].map((i) => logos.slice(i * per, (i + 1) * per));
  return (
    <>
      <div className="marquee" data-reveal="up">
        {lines.map((line, i) => (
          <div className="marquee__track" key={i}>
            {[0, 1, 2, 3].map((copy) => (
              <ul className="marquee__row" key={copy} aria-hidden={copy > 0 || undefined}>
                {line.map((c) => (
                  <li className="marquee__logo" key={c.abbr} title={c.name}>
                    <img src={c.logo} alt={copy ? "" : c.name} loading="lazy" width={148} height={148} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
      {names.length > 0 && (
        <p className="clients__more" data-reveal="up">
          Also: {names.map((c) => c.name).join(" · ")}
        </p>
      )}
    </>
  );
}

export function CertificationList() {
  return (
    <table className="doctable">
      <caption className="sr-only">Management system certifications</caption>
      <thead>
        <tr>
          <th scope="col">Standard</th>
          <th scope="col">Scope</th>
        </tr>
      </thead>
      <tbody>
        {CERTIFICATIONS.map((c) => (
          <tr key={c.code}>
            <td>{c.code}</td>
            <td>{c.scope}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GreenRatings() {
  return (
    <table className="doctable">
      <caption className="sr-only">Green-rated projects</caption>
      <thead>
        <tr>
          <th scope="col">Rating</th>
          <th scope="col">Project</th>
        </tr>
      </thead>
      <tbody>
        {GREEN_RATINGS.map((g) => {
          const p = getProject(g.project);
          return (
            <tr key={g.project}>
              <td>{g.rating}</td>
              <td>
                {p ? (
                  <Link className="link" href={`/projects/${p.slug}/`}>
                    {p.name}, {p.city}
                  </Link>
                ) : (
                  g.project
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const fmtDate = (d: string) =>
  d.length === 4 ? d : new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export function MediaArchive({ limit }: { limit?: number }) {
  const list = limit ? MEDIA.slice(0, limit) : MEDIA;
  return (
    <ol className="archive">
      {list.map((m) => (
        <li key={m.title}>
          <span className="a-date mono">{fmtDate(m.date)}</span>
          <span className="a-kind mono">{m.kind}</span>
          <div className="a-title">
            <h3 className="h3">{m.title}</h3>
            <p className="muted small" style={{ marginTop: 6 }}>
              {m.text}
            </p>
          </div>
          {m.href && (
            <Link className="a-link arrow small" href={m.href}>
              Read
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}
