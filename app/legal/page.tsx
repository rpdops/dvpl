import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { SectionIndex } from "@/components/ui/SectionIndex";

export const metadata: Metadata = { title: "Terms and privacy" };

/** Text carried over from the live site's Terms of Use and Privacy Policy. */
const TERMS = [
  "By accessing or using the DVPL website, users agree to abide by these Terms of Use. DVPL reserves the right to update or modify these terms at any time, and continued use of the site signifies acceptance of any changes.",
  "All content, including text, images, certifications, graphics and project information, is the exclusive property of DVPL. Users may view, download or reference materials only for personal or non-commercial purposes. Any duplication, alteration or unauthorised distribution is prohibited without prior written consent from DVPL.",
  "DVPL strives to keep information accurate and up to date. Project details, timelines and descriptions may change; DVPL does not guarantee absolute accuracy and is not liable for reliance placed on the information presented.",
  "The website may link to external websites for convenience. DVPL is not responsible for the content, security or practices of third-party platforms.",
  "DVPL is not responsible for direct or indirect losses arising from website use, content interpretation or temporary unavailability of the site.",
];
const PRIVACY = [
  "DVPL may collect basic information such as your name, email address, phone number and details submitted through enquiry forms, along with non-personal data such as browser type, device information and website interaction patterns for analytics and improvement.",
  "This information is used only to respond to enquiries, improve the user experience, share project updates if you subscribe, and improve website performance. DVPL does not sell, rent or trade user data.",
  "DVPL applies reasonable technical and administrative measures to protect personal information. No online transmission is fully secure, and absolute protection cannot be guaranteed.",
  "Some sections may link to external sites or use third-party tools such as analytics. DVPL is not responsible for their privacy practices.",
  "DVPL may revise this policy periodically. Continued use of the website signifies acceptance of any updates.",
];

export default function LegalPage() {
  return (
    <>
      <PageHead crumb="Legal" title="Terms of use and privacy policy" lead="Carried over unchanged in substance from the current DVPL website. This concept site itself collects no data." />
      {(
        [
          ["terms", "01", "Terms of use", TERMS],
          ["privacy", "02", "Privacy policy", PRIVACY],
        ] as const
      ).map(([id, n, title, items]) => (
        <section key={id} id={id} className="section wrap" aria-labelledby={`l-${id}`}>
          <SectionIndex n={n} label={title} />
          <div className="grid">
            <h2 id={`l-${id}`} className="h2 c-1-5">
              {title}
            </h2>
            <ol className="c-6-13">
              {items.map((t, i) => (
                <li key={i} className="rule-top" style={{ display: "grid", gridTemplateColumns: "3em 1fr", padding: "16px 0 24px" }}>
                  <span className="mono muted">{`${n}.${i + 1}`}</span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ))}
    </>
  );
}
