import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ConceptNotice } from "@/components/site/ConceptNotice";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ScrollFx } from "@/components/site/ScrollFx";
import { PageTransition } from "@/components/site/PageTransition";

export const metadata: Metadata = {
  title: {
    default: "Dee Vee Projects Limited",
    template: "%s · Dee Vee Projects Limited",
  },
  description:
    "Speculative redesign of the Dee Vee Projects Limited website, prepared by VOINA as an unsolicited proposal. Not the official DVPL website.",
  // Concept only: on the page the notice bar says so; here the description and
  // link preview say so wherever the link travels, and it is never indexed.
  robots: { index: false, follow: false, nocache: true },
  icons: { icon: "/media/dvpl/dvpl1-rbg.png" },
  openGraph: {
    title: "DVPL: website concept by VOINA",
    description: "Speculative redesign proposal. Not the official website of Dee Vee Projects Limited.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#04060c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <ConceptNotice />
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <PageTransition />
        <ScrollFx />
      </body>
    </html>
  );
}
