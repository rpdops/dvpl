import Link from "next/link";
import { COMPANY } from "@/content/company";
import { CONTACT, DOWNLOADS, NAV, OFFICES } from "@/content/site";

export function SiteFooter() {
  return (
    <footer className="footer" data-tone="dark">
      <p className="footer__big">
        Perform.
        <br />
        Transform.
      </p>
      <div className="footer__cols">
        <div className="footer__col">
          <h2>Dee Vee Projects Limited</h2>
          <p className="small">
            CIN {COMPANY.cin}
            <br />
            Incorporated 4 June 2012
          </p>
        </div>
        {OFFICES.map((o) => (
          <div className="footer__col" key={o.type}>
            <h2>{o.type}</h2>
            <address className="small" style={{ fontStyle: "normal" }}>
              {o.name}
              <br />
              {o.lines.map((l) => (
                <span key={l}>
                  {l}
                  <br />
                </span>
              ))}
            </address>
          </div>
        ))}
        <div className="footer__col">
          <h2>Contact</h2>
          <ul className="small">
            <li>
              <a href={`mailto:${CONTACT.general}`}>{CONTACT.general}</a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.careers}`}>{CONTACT.careers}</a>
            </li>
            <li>{CONTACT.hours}</li>
          </ul>
        </div>
        <div className="footer__col">
          <h2>Site</h2>
          <ul className="small">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="footer__col">
          <h2>Downloads</h2>
          <ul className="small">
            {DOWNLOADS.filter((d) => d.href).map((d) => (
              <li key={d.name}>
                <a href={d.href} rel="noopener">
                  {d.name} ({d.type})
                </a>
              </li>
            ))}
            <li>
              <Link href="/downloads/">Download centre</Link>
            </li>
          </ul>
        </div>
        <div className="footer__col">
          <h2>Legal</h2>
          <ul className="small">
            <li>
              <Link href="/legal/#terms">Terms of use</Link>
            </li>
            <li>
              <Link href="/legal/#privacy">Privacy policy</Link>
            </li>
            <li>
              <Link href="/concept/">About this concept</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer__base mono">
        <span>© Dee Vee Projects Limited. Content and photographs: DVPL.</span>
        <span>Concept design and development: VOINA. Not the official website.</span>
      </div>
    </footer>
  );
}
