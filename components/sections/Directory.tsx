import { CERTIFICATIONS, CLIENTS, GREEN_RATINGS, PEOPLE, PEOPLE_GROUPS } from "@/content/company";
import { getProject } from "@/content/projects";
import { MEDIA } from "@/content/site";
import Link from "next/link";
import { ClientParallax } from "./ClientParallax";

/**
 * Client logos: the twelve logos DVPL publishes, in their own colours, as a
 * column parallax (ClientParallax, adapted from Skiper UI). The other clients
 * follow by name.
 */
export function ClientGrid() {
  const logos = CLIENTS.filter((c) => c.logo).map((c) => ({ src: c.logo!, name: c.name }));
  const names = CLIENTS.filter((c) => !c.logo);
  return (
    <>
      <ClientParallax logos={logos} />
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

export function LeadershipDirectory({ groups }: { groups?: string[] }) {
  return (
    <div>
      {PEOPLE_GROUPS.filter((g) => !groups || groups.includes(g.id)).map((g) => (
        <div className="people" key={g.id}>
          <h3 className="people__title">{g.label}</h3>
          <ul>
            {PEOPLE.filter((p) => p.group === g.id).map((p) => (
              <li key={p.name} className="person">
                {p.photo && (
                  <div className="person__img">
                    <img src={p.photo} alt={`Portrait of ${p.name}`} loading="lazy" decoding="async" />
                  </div>
                )}
                <strong>{p.name}</strong>
                {(p.role || p.independent) && <span className="small muted">{p.role ?? "Independent director"}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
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
