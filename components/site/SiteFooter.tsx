import Link from "next/link";
import { COMPANY } from "@/content/company";
import { CONTACT, DOWNLOADS, NAV, OFFICES } from "@/content/site";

/** The same Google Maps embed of Dee Vee House the live site's footer uses. */
const MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d14879.908033996784!2d81.88121!3d21.229474!3m2!1i1024!2i768!4f19.1!3m3!1m2!1s0x3a28dda45acac7df%3A0x6dc15c2051fb530f!2sDEE%20VEE%20HOUSE!5e0!3m2!1sen!2sin!4v1732800000000!5m2!1sen!2sin";
const MAP_LINK =
  "https://www.google.com/maps/search/?api=1&query=Dee+Vee+House+VIP+Road+Raipur";

export function SiteFooter() {
  return (
    <footer className="footer" data-tone="dark">
      <div className="footer__top">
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
              {NAV.filter((n) => n.href !== "/contact/").map((n) => (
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
        </div>
        <figure className="footer__map">
          <div className="footer__frame">
            <iframe
              src={MAP_EMBED}
              title="Dee Vee House, DVPL head office, on Google Maps"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
          <figcaption>
            <span>Dee Vee House, VIP Road, Raipur</span>
            <a href={MAP_LINK} target="_blank" rel="noopener">
              Directions
            </a>
          </figcaption>
        </figure>
      </div>
      <div className="footer__base">
        <span>© Dee Vee Projects Limited. Content and photographs: DVPL.</span>
        <ul className="footer__legal">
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
        <span>
          Concept design and development: VOINA. Not the official website.
        </span>
      </div>
    </footer>
  );
}
