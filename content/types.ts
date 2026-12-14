/**
 * Content model. Every public fact carries a source and a verification
 * status so nothing reaches the page without provenance. Verification notes
 * are internal and are not rendered on public pages (see /concept for the
 * proposal-only record).
 */

export type Verification =
  | "verified-official" // DVPL live site / official government source
  | "historical-profile" // DVPL company profile PDF (date unknown, may be stale)
  | "external-pending" // third-party source, awaiting DVPL confirmation
  | "client-approval" // known, but needs DVPL sign-off before publishing
  | "missing" // field exists, information not available
  | "placeholder";

export interface Source {
  id: string;
  label: string;
  url?: string;
  accessed: string; // ISO date
}

export interface Metric {
  id: string;
  value: number;
  prefix?: string;
  suffix?: string; // "+" etc.
  unit?: string;
  label: string;
  note?: string;
  source: string; // Source.id
  reportingDate?: string;
  verification: Verification;
}

export type Vertical = "infra" | "realty" | "mining";

export type Sector =
  | "government"
  | "education"
  | "healthcare"
  | "commercial"
  | "residential"
  | "roads-highways"
  | "railways"
  | "water"
  | "industrial"
  | "recreational";

/** "unconfirmed": named in the historical profile only; never shown as ongoing */
export type ProjectStatus = "completed" | "ongoing" | "unconfirmed";

export interface ProjectImage {
  src: string;
  alt: string;
  credit: string;
  /** e.g. "illustrative render" when the source marks it so */
  note?: string;
  /** a photograph that is not DVPL's own: its page, for the credits on /concept */
  sourceUrl?: string;
}

export interface Project {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  summary?: string;
  vertical: Vertical;
  sector: Sector;
  client?: string;
  city: string;
  state: string;
  stateCode: string;
  country: "India";
  /** city-level marker from the live site's presence map, not a site survey */
  coords?: [number, number];
  status: ProjectStatus;
  milestones?: { date: string; label: string; source: string }[];
  scope?: string;
  certifications?: string[];
  awards?: string[];
  cover?: ProjectImage;
  gallery?: ProjectImage[];
  featured?: boolean;
  landmark?: boolean;
  sources: string[];
  verification: Verification;
  /** internal only */
  notes?: string;
  updated: string;
}

export interface Person {
  name: string;
  role?: string;
  group: "promoter" | "whole-time-director" | "director" | "president" | "vice-president" | "key-personnel";
  independent?: boolean;
  /** portrait from the live site's Our Team page */
  photo?: string;
  verification: Verification;
}
