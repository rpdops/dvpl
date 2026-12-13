import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { DOWNLOADS } from "@/content/site";

export const metadata: Metadata = { title: "Download centre", description: "DVPL company profile, brochures, certificates and policies." };

export default function DownloadsPage() {
  return (
    <>
      <PageHead crumb="Downloads" title="Download centre" lead="Public corporate documents. Confidential or internal documents are never published here." />
      <section className="wrap" style={{ paddingBottom: "var(--section)" }}>
        <table className="doctable">
          <caption className="sr-only">Documents</caption>
          <thead>
            <tr>
              <th scope="col">Document</th>
              <th scope="col">Format</th>
              <th scope="col">Notes</th>
              <th scope="col">
                <span className="sr-only">Link</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {DOWNLOADS.map((d) => (
              <tr key={d.name}>
                <td>{d.name}</td>
                <td className="mono">{d.type}</td>
                <td className="small muted">{d.note}</td>
                <td style={{ textAlign: "right" }}>
                  {d.href ? (
                    <a className="arrow small" href={d.href} rel="noopener">
                      Open
                    </a>
                  ) : (
                    <span className="mono muted">Pending</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
