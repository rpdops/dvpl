import type { Metric, Person } from "./types";

export const COMPANY = {
  legalName: "Dee Vee Projects Limited",
  short: "DVPL",
  cin: "U45209CT2012PLC000382",
  incorporated: "2012-06-04",
  classification: "Unlisted public limited company (non-government)",
  motto: "Perform. Transform.",
  /** existing homepage line, retained */
  welcome: "Welcome to a legacy of excellence",
  founder: "Shri Nanji Bhai Patel",
  /**
   * Live site and profile say 1989; a CRISIL report says 1980.
   * The site uses 1989 (the live site's own date) until DVPL confirms.
   */
  foundedYear: 1989,
  domain: "dvplindia.in",
} as const;

/** Single source for every metric on the site. Rendered by <MetricGrid>. */
export const METRICS: Metric[] = [
  { id: "years", value: 35, suffix: "+", label: "Years of construction practice", note: "From M/S Patel Enterprises, 1989", source: "live", verification: "verified-official" },
  { id: "states", value: 13, suffix: "", label: "States with DVPL projects", source: "live", verification: "verified-official" },
  { id: "projects", value: 100, suffix: "+", label: "Projects handled", source: "live", verification: "verified-official" },
  { id: "area", value: 240, suffix: "+", unit: "lakh sq ft", label: "Built area delivered", source: "live", verification: "verified-official" },
  { id: "people", value: 3000, suffix: "+", label: "People on DVPL teams", source: "live", verification: "verified-official" },
  { id: "subcontractors", value: 500, suffix: "+", label: "Subcontractors", source: "live", verification: "verified-official" },
];

/** Optional block: hidden until DVPL approves (see FEATURES.credentials). */
export const CREDENTIALS: Metric[] = [
  { id: "rating-lt", value: 0, label: "CRISIL A / Positive: long-term rating", source: "crisil", reportingDate: "2026-12-04", verification: "client-approval" },
  { id: "rating-st", value: 0, label: "CRISIL A1: short-term rating", source: "crisil", reportingDate: "2026-12-04", verification: "client-approval" },
  { id: "turnover", value: 1688, prefix: "₹", unit: "crore", label: "FY 2025–26 turnover (estimated, unaudited)", source: "crisil", verification: "client-approval" },
  { id: "orderbook", value: 6853, prefix: "₹", unit: "crore", label: "Order book at 30 Sep 2026", source: "crisil", verification: "client-approval" },
];

export const FEATURES = {
  /** flip to true only after DVPL approves the CRISIL figures */
  credentials: false,
};

export const TIMELINE: { year: string; title: string; text: string; photo?: { src: string; alt: string; credit: string } }[] = [
  {
    year: "1989",
    title: "M/S Patel Enterprises",
    text: "Founded by Shri Nanji Bhai Patel.",
    photo: { src: "/media/dvpl/timeline/1989.webp", alt: "Watercolour portrait of Shri Nanji Bhai Patel", credit: "Portrait: dvplindia.in" },
  },
  {
    year: "2012",
    title: "Dee Vee Projects Limited",
    text: "Incorporated on 4 June 2012, with its registered office in Korba.",
    photo: { src: "/media/dvpl/dvhouse.webp", alt: "Illustration of Dee Vee House, DVPL's head office in Raipur", credit: "Illustration: DVPL" },
  },
  {
    year: "2025",
    title: "₹1,000 crore and 100 projects",
    text: "Turnover passes ₹1,000 crore, with more than 100 projects delivered.",
    photo: { src: "/media/dvpl/timeline/2025.webp", alt: "Illustration of a building under construction, a finished campus and mining machinery", credit: "Illustration: dvplindia.in" },
  },
  {
    year: "Nov 2025",
    title: "New Vidhan Sabha inaugurated",
    text: "The new Chhattisgarh Vidhan Sabha at Nava Raipur was inaugurated on 1 November 2025.",
    photo: { src: "/media/dvpl/events/1000014731.webp", alt: "Inauguration of the new Vidhan Sabha building: the portico and lawn", credit: "Photo: DVPL" },
  },
];

export const MISSION = {
  mission:
    "To specialise in all segments of construction activity, with quality supervision, sound systems and a respectful workplace, and to deliver projects on schedule and on budget.",
  vision: "To be the preferred source of quality construction services while building a strong, sustainable and successful organisation.",
  values: "Expert teams, a commitment to quality and the reliability to meet every specification and schedule.",
};

/** Leadership message from the live site's Director's Desk, lightly trimmed. */
export const LEADERSHIP_MESSAGE = {
  author: "Dinesh Kumar Patel",
  onBehalfOf: "On behalf of all Promoters and Whole-Time Directors",
  paragraphs: [
    "Our strength lies in integrity, innovation and people. We don’t just build structures: we create spaces that move communities forward. Each project reflects our commitment to excellence, collaboration and inclusivity.",
    "At DVPL, growth is not measured in numbers alone. It is measured in the impact we create and the trust we earn. With a dedicated team that believes in our purpose, we continue to move forward with confidence and conviction.",
    "As we look ahead, our promise remains the same: to Perform. Transform. and Inspire.",
  ],
};

/**
 * Names and groups as published on the live site's Our Team page.
 * Individual titles are shown only where the live site states them.
 * Registry classifications differ (brief §13); confirm before launch.
 */
const TEAM: Person[] = [
  ...["Dinesh Kumar Patel", "Vikas Ranjan Mahto", "Navin Kumar Patel", "Vivek Ranjan Mahto"].map((name) => ({ name, group: "promoter" as const, verification: "verified-official" as const })),
  ...["Ashok Patel", "Deepak Patel", "Deep Patel", "Ritesh Bhawnani", "Hitesh Luna"].map((name) => ({ name, group: "whole-time-director" as const, verification: "verified-official" as const })),
  ...["Avinash Bansal", "Sumit R. Das", "Dheeraj Dubey", "Swati Das"].map((name) => ({ name, group: "director" as const, verification: "verified-official" as const })),
  { name: "Rishabh Agrawal", group: "director", independent: true, verification: "historical-profile" },
  { name: "Bimlesh K. Mishra", role: "President, Infrastructure", group: "president", verification: "historical-profile" },
  { name: "Manoj Patel", role: "President, Mining", group: "president", verification: "historical-profile" },
  { name: "Gaurav Gupta", role: "Vice President, Infrastructure", group: "vice-president", verification: "historical-profile" },
  { name: "N.V. Subrahmanyam", role: "Vice President, Infrastructure", group: "vice-president", verification: "historical-profile" },
  { name: "C. S. Tiwari", group: "vice-president", verification: "verified-official" },
  { name: "Manas K.M. Agrawal", role: "Vice President, Realty", group: "vice-president", verification: "historical-profile" },
  { name: "Manish Patel", role: "Vice President, Infrastructure", group: "vice-president", verification: "historical-profile" },
  { name: "Nainesh Patel", role: "Vice President, Infrastructure", group: "vice-president", verification: "historical-profile" },
  { name: "Sandip V. Pajai", role: "Vice President, Infrastructure", group: "vice-president", verification: "historical-profile" },
  ...["P. N. Patel", "Satish K. Sarawgi", "Manish Biwalkar", "Anil K. Hota", "Yogesh Patel", "Rajesh Singh", "Rajesh Patel", "Rejy Jacob", "Raman Kumar Jha"].map((name) => ({ name, group: "key-personnel" as const, verification: "verified-official" as const })),
];

/** Portraits: taken from the live site's Our Team page, one per name. */
const portrait = (name: string) => `/media/dvpl/people/${name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}.webp`;
export const PEOPLE: Person[] = TEAM.map((p) => ({ ...p, photo: portrait(p.name) }));

export const PEOPLE_GROUPS: { id: Person["group"]; label: string; one: string }[] = [
  { id: "promoter", label: "Promoters", one: "Promoter" },
  { id: "whole-time-director", label: "Whole-time directors", one: "Whole-time director" },
  { id: "director", label: "Directors", one: "Director" },
  { id: "president", label: "Presidents", one: "President" },
  { id: "vice-president", label: "Vice presidents", one: "Vice president" },
  { id: "key-personnel", label: "Key personnel", one: "Key personnel" },
];

export const ORG_STRUCTURE = [
  { name: "Business Management Administration", units: ["Marketing", "Human resources", "Business development", "Tendering"] },
  { name: "Project Management Office", units: ["Buildings", "Infrastructure projects", "Project execution"] },
  { name: "Finance and Accounts", units: ["Costing", "Budgeting", "Funding", "Auditing"] },
  { name: "Procurement", units: ["Procurement", "Inventory management"] },
];

/**
 * Clients. The twelve with a logo are the logo wall on dvplindia.in
 * (/ourclients), files taken from the live site; the rest are names from the
 * brief / company profile with no logo on the live site.
 */
export const CLIENTS: { abbr: string; name: string; logo?: string }[] = [
  { abbr: "CPWD", name: "Central Public Works Department", logo: "/media/dvpl/logos/cpwd.png" },
  { abbr: "NHAI", name: "National Highways Authority of India", logo: "/media/dvpl/logos/nhai.png" },
  { abbr: "NBCC", name: "NBCC (India) Limited", logo: "/media/dvpl/logos/nbcc.png" },
  { abbr: "AAI", name: "Airports Authority of India", logo: "/media/dvpl/logos/aai.png" },
  { abbr: "NPCIL", name: "Nuclear Power Corporation of India", logo: "/media/dvpl/logos/npcil.png" },
  { abbr: "NALCO", name: "National Aluminium Company", logo: "/media/dvpl/logos/nalco.png" },
  { abbr: "SECL", name: "South Eastern Coalfields Limited", logo: "/media/dvpl/logos/secl.png" },
  { abbr: "SECR", name: "South East Central Railway", logo: "/media/dvpl/logos/secr.png" },
  { abbr: "B&R", name: "Bridge & Roof Co. (India) Ltd", logo: "/media/dvpl/logos/bridge-roof.png" },
  { abbr: "MRIDC", name: "Maharashtra Rail Infrastructure Development Corporation", logo: "/media/dvpl/logos/mridc.png" },
  { abbr: "CGMSC", name: "Chhattisgarh Medical Services Corporation", logo: "/media/dvpl/logos/cgmsc.png" },
  { abbr: "MPIDC", name: "MP Industrial Development Corporation", logo: "/media/dvpl/logos/mpidc.png" },
  { abbr: "RVNL", name: "Rail Vikas Nigam Limited" },
  { abbr: "IRCON", name: "IRCON International" },
  { abbr: "NTPC", name: "NTPC Limited" },
  { abbr: "MECON", name: "MECON Limited" },
  { abbr: "MP PWD", name: "Madhya Pradesh Public Works Department" },
  { abbr: "MHADA", name: "Maharashtra Housing and Area Development Authority" },
  { abbr: "NRANVP", name: "Nava Raipur Atal Nagar Vikas Pradhikaran" },
];

export const CERTIFICATIONS = [
  { code: "ISO 9001:2015", scope: "Quality management" },
  { code: "ISO 14001:2015", scope: "Environmental management" },
  { code: "ISO 45001:2018", scope: "Occupational health and safety" },
  { code: "ISO/IEC 27001:2022", scope: "Information security management" },
];

export const GREEN_RATINGS = [
  { project: "civil-aviation-research-organisation", rating: "GRIHA 5 Star" },
  { project: "all-india-institute-of-ayurveda", rating: "ASSOCHAM 5 GEM" },
  { project: "iim-sambalpur", rating: "GRIHA 4 Star" },
  { project: "esic-hospital-indore", rating: "GRIHA 3 Star" },
];

export const POLICIES = {
  quality: [
    "We provide quality work that meets the project’s standards, specifications and schedule while staying profitable and competitive.",
    "We improve continuously through quality processes directed by an expert management team.",
  ],
  hse: [
    "Work is performed in the safest possible manner, consistent with health and safety law and the regulations for construction projects.",
    "Every employee in construction is entitled to a safe and healthy workplace; every reasonable precaution is taken to provide one.",
    "Our goal is to eliminate or minimise the hazards that cause accidents and injuries. Any accident is treated as serious and thoroughly investigated.",
    "HSE policy copies are distributed to employees and explained in detail. Compliance is reviewed at every level and violations are tracked to closure.",
  ],
  csr: [
    "Improving educational facilities for differently abled and underprivileged children.",
    "Providing food to weaker sections through charitable trusts.",
    "Supporting NGOs that train people in skills for better livelihoods.",
  ],
};

export const RECOGNITION = [
  { name: "Jay Prakash Sinha", award: "Best Performance of the Year 2024", location: "Head Office, Raipur", photo: "/media/dvpl/employees/IMG-20251014-WA0000.webp" },
  { name: "Babita Jaiswal", award: "Punctuality Award of the Year 2024", location: "Head Office, Raipur", photo: "/media/dvpl/employees/IMG-20251014-WA0001.webp" },
  { name: "Rameshwar Seth", award: "Best Employee, Food Services, 2024", location: "Head Office, Raipur", photo: "/media/dvpl/employees/IMG-20251014-WA0002.webp" },
  { name: "Nayan Jyoti Chowdhury", award: "Best Employee of the Year 2023", location: "Head Office, Raipur", photo: "/media/dvpl/employees/1000015306.jpg" },
];
