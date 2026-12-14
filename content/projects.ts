/**
 * Project database. Built from the live site's presence map (completed /
 * ongoing per city), its gallery captions and landmark/green-rated lists,
 * plus the company profile items named in the brief.
 *
 * Rules:
 *  - unknown fields are omitted, never invented
 *  - `status` follows the live site; where a later official source exists
 *    it is added as a milestone, not silently changed
 *  - coords are city-level markers, not site surveys
 */

import type { Project, ProjectImage, Sector } from "./types";

const UPDATED = "2026-12-14";
const IMG = "/media/dvpl";
const credit = "DVPL (dvplindia.in)";

const img = (path: string, alt: string, note?: string): ProjectImage => ({ src: `${IMG}/${path}`, alt, credit, note });
/**
 * Where DVPL has no photograph of a site, a freely licensed photograph of the
 * facility the project belongs to (never a different building that merely
 * shares the town). Credits are listed on /concept and in docs/verification.md.
 */
const web = (slug: string, alt: string, by: string, license: string, page: string): ProjectImage => ({
  src: `/media/web/${slug}.webp`,
  alt,
  credit: `${by}, ${license}, via Wikimedia Commons`,
  sourceUrl: page,
});

type Loc = { city: string; state: string; stateCode: string; coords: [number, number] };
const L: Record<string, Loc> = {
  navaRaipur: { city: "Nava Raipur", state: "Chhattisgarh", stateCode: "CG", coords: [21.233, 81.633] },
  raipur: { city: "Raipur", state: "Chhattisgarh", stateCode: "CG", coords: [21.251, 81.63] },
  bilaspur: { city: "Bilaspur", state: "Chhattisgarh", stateCode: "CG", coords: [22.078, 82.139] },
  ambikapur: { city: "Ambikapur", state: "Chhattisgarh", stateCode: "CG", coords: [23.117, 83.2] },
  sipat: { city: "Sipat", state: "Chhattisgarh", stateCode: "CG", coords: [22.13, 82.29] },
  arang: { city: "Arang", state: "Chhattisgarh", stateCode: "CG", coords: [21.2, 81.97] },
  manendragarh: { city: "Manendragarh", state: "Chhattisgarh", stateCode: "CG", coords: [23.2, 82.2] },
  janjgir: { city: "Janjgir-Champa", state: "Chhattisgarh", stateCode: "CG", coords: [22.01, 82.58] },
  gevra: { city: "Gevra", state: "Chhattisgarh", stateCode: "CG", coords: [22.33, 82.6] },
  delhi: { city: "New Delhi", state: "Delhi", stateCode: "DL", coords: [28.614, 77.209] },
  goa: { city: "Dhargal", state: "Goa", stateCode: "GA", coords: [15.65, 73.83] },
  yamunanagar: { city: "Yamunanagar", state: "Haryana", stateCode: "HR", coords: [30.129, 77.273] },
  indore: { city: "Indore", state: "Madhya Pradesh", stateCode: "MP", coords: [22.718, 75.859] },
  jabalpur: { city: "Jabalpur", state: "Madhya Pradesh", stateCode: "MP", coords: [23.181, 79.986] },
  shahdol: { city: "Shahdol", state: "Madhya Pradesh", stateCode: "MP", coords: [23.3, 81.36] },
  singrauli: { city: "Singrauli", state: "Madhya Pradesh", stateCode: "MP", coords: [24.187, 82.675] },
  bhandara: { city: "Bhandara", state: "Maharashtra", stateCode: "MH", coords: [21.18, 79.58] },
  sambhajinagar: { city: "Chhatrapati Sambhaji Nagar", state: "Maharashtra", stateCode: "MH", coords: [19.886, 75.336] },
  deori: { city: "Deori", state: "Maharashtra", stateCode: "MH", coords: [21.07, 80.37] },
  gondia: { city: "Gondia", state: "Maharashtra", stateCode: "MH", coords: [21.467, 80.133] },
  hingoli: { city: "Hingoli", state: "Maharashtra", stateCode: "MH", coords: [19.717, 77.15] },
  nagpur: { city: "Nagpur", state: "Maharashtra", stateCode: "MH", coords: [21.147, 79.089] },
  pune: { city: "Pune", state: "Maharashtra", stateCode: "MH", coords: [18.52, 73.857] },
  damanjodi: { city: "Damanjodi", state: "Odisha", stateCode: "OD", coords: [18.76, 82.92] },
  koraput: { city: "Koraput (Sunabeda)", state: "Odisha", stateCode: "OD", coords: [18.817, 82.636] },
  sambalpur: { city: "Sambalpur", state: "Odisha", stateCode: "OD", coords: [21.467, 83.97] },
  talcher: { city: "Talcher", state: "Odisha", stateCode: "OD", coords: [20.95, 85.23] },
  darlipali: { city: "Darlipali", state: "Odisha", stateCode: "OD", coords: [21.95, 83.87] },
  hyderabad: { city: "Hyderabad", state: "Telangana", stateCode: "TS", coords: [17.385, 78.487] },
  noida: { city: "Noida", state: "Uttar Pradesh", stateCode: "UP", coords: [28.536, 77.391] },
  gandhinagar: { city: "Gandhinagar", state: "Gujarat", stateCode: "GJ", coords: [23.219, 72.635] },
  sindri: { city: "Sindri", state: "Jharkhand", stateCode: "JH", coords: [23.749, 86.706] },
  rawatbhata: { city: "Rawatbhata", state: "Rajasthan", stateCode: "RJ", coords: [24.93, 75.59] },
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

type Input = Omit<Project, "id" | "slug" | "country" | "updated" | "city" | "state" | "stateCode" | "coords" | "vertical" | "verification" | "sources"> & {
  loc: keyof typeof L;
  slug?: string;
  vertical?: Project["vertical"];
  sources?: string[];
  verification?: Project["verification"];
};

let n = 0;
const p = (i: Input): Project => {
  const { loc, ...rest } = i;
  n++;
  return {
    id: `DVPL-${String(n).padStart(3, "0")}`,
    slug: i.slug ?? slugify(`${i.shortName ?? i.name} ${L[loc].city}`),
    country: "India",
    vertical: "infra",
    sources: ["live"],
    verification: "verified-official",
    updated: UPDATED,
    ...L[loc],
    ...rest,
  };
};

export const PROJECTS: Project[] = [
  /* ── landmark / featured ─────────────────────────────────────────── */
  p({
    name: "New Chhattisgarh Vidhan Sabha",
    slug: "chhattisgarh-vidhan-sabha",
    summary:
      "The new legislative assembly complex for Chhattisgarh at Nava Raipur, organised in three wings: the assembly secretariat; the main chamber, Central Hall and offices of the Speaker and Chief Minister; and ministers’ offices.",
    sector: "government",
    loc: "navaRaipur",
    status: "ongoing",
    milestones: [{ date: "2025-11-01", label: "Inaugurated by the Prime Minister on Chhattisgarh’s 25th foundation day", source: "pmo" }],
    cover: img("gallery/nvs.webp", "Front elevation of the new Chhattisgarh Vidhan Sabha, with domed pavilions above a colonnaded entrance"),
    gallery: [
      { src: "/media/dvpl/events/1000014731.webp", alt: "Inauguration of the new Vidhan Sabha building: the portico and lawn", credit: "DVPL" },
      { src: "/media/dvpl/events/1000014733.webp", alt: "The new assembly chamber under its leaf-pattern ceiling", credit: "DVPL" },
    ],
    featured: true,
    landmark: true,
    sources: ["live", "pmo", "theprint"],
    notes: "Live site still lists this under ongoing. Confirm handover status and DVPL's exact scope before stating it.",
  }),
  p({
    name: "Civil Aviation Research Organisation",
    shortName: "CARO",
    slug: "civil-aviation-research-organisation",
    sector: "education",
    client: "Airports Authority of India",
    loc: "hyderabad",
    status: "completed",
    certifications: ["GRIHA 5 Star"],
    cover: img("landmarkProjectspic/landmark02.webp", "Civil Aviation Research Organisation campus, Hyderabad"),
    gallery: [img("greenratedProjects/greenrated2.webp", "CARO building exterior")],
    featured: true,
    landmark: true,
    sources: ["live", "profile"],
  }),
  p({
    name: "Indian Institute of Management Sambalpur",
    shortName: "IIM Sambalpur",
    slug: "iim-sambalpur",
    summary: "Permanent campus for IIM Sambalpur.",
    sector: "education",
    client: "NBCC",
    loc: "sambalpur",
    status: "completed",
    certifications: ["GRIHA 4 Star"],
    cover: img("landmarkProjectspic/landmark05.webp", "IIM Sambalpur permanent campus"),
    gallery: [img("greenratedProjects/greenrated3.webp", "IIM Sambalpur academic block")],
    featured: true,
    landmark: true,
    sources: ["live", "profile"],
  }),
  p({
    name: "All India Institute of Ayurveda",
    shortName: "AIIA Goa",
    slug: "all-india-institute-of-ayurveda",
    sector: "healthcare",
    client: "NBCC",
    loc: "goa",
    status: "completed",
    certifications: ["ASSOCHAM 5 GEM"],
    cover: img("landmarkProjectspic/landmark01.webp", "All India Institute of Ayurveda campus, Dhargal, Goa"),
    featured: true,
    landmark: true,
    sources: ["live", "profile"],
  }),
  p({
    name: "Indira Gandhi National Centre for the Arts",
    shortName: "IGNCA",
    slug: "ignca-janpath",
    sector: "recreational",
    loc: "delhi",
    status: "completed",
    awards: ["CPWD: Second Best Project of 2021"],
    cover: img("landmarkProjectspic/landmark03.webp", "Indira Gandhi National Centre for the Arts, Janpath"),
    featured: true,
    landmark: true,
    notes: "Live site map lists 'Hotel Janpath' as completed in Delhi; gallery captions this image IGNCA, Janpath. Confirm whether these are one project.",
  }),
  p({
    name: "ESIC Hospital",
    slug: "esic-hospital-indore",
    sector: "healthcare",
    loc: "indore",
    status: "completed",
    certifications: ["GRIHA 3 Star"],
    cover: img("greenratedProjects/greenrated4.webp", "ESIC Hospital, Indore"),
    featured: true,
    sources: ["live", "profile"],
  }),
  p({
    name: "HUDCO Integrated Office Complex",
    slug: "hudco-integrated-office-noida",
    scope: "Design, engineering, procurement and construction",
    sector: "commercial",
    client: "NBCC",
    loc: "noida",
    status: "ongoing",
    cover: img("gallery/Picture5.webp", "HUDCO integrated office complex, Sector 62, Noida"),
    featured: true,
    sources: ["live", "profile"],
    verification: "historical-profile",
    notes: "Status not on live presence map; shown on live site as a latest project.",
  }),
  p({
    name: "External Areas, Parliament Complex",
    slug: "parliament-complex-external-areas",
    sector: "government",
    loc: "delhi",
    status: "completed",
    cover: img("landmarkProjectspic/landmark06.webp", "External areas in the Parliament complex, New Delhi"),
    landmark: true,
  }),
  p({
    name: "Central Business District, Sector 21",
    shortName: "CBD Complex",
    slug: "cbd-complex-sector-21",
    summary: "Commercial Retail Phase 1 and CBD Complex Phase 2 are complete; further CBD work is under way.",
    sector: "commercial",
    loc: "navaRaipur",
    status: "ongoing",
    cover: img("landmarkProjectspic/landmark04.webp", "Central Business District, Sector 21, Nava Raipur"),
    gallery: [img("gallery/g01.webp", "CBD retail, Sector 21")],
    landmark: true,
  }),

  /* ── ongoing (live presence map) ─────────────────────────────────── */
  p({ name: "Central University of Odisha", sector: "education", loc: "koraput", status: "ongoing", cover: img("latestProjects/latestp1.webp", "Central University of Odisha campus works"), featured: true }),
  p({ name: "Government Medical College and Allied Buildings", shortName: "Govt. Medical College", sector: "healthcare", loc: "hingoli", status: "ongoing", cover: img("latestProjects/latestp2.webp", "Government Medical College, Hingoli") }),
  p({ name: "Government Medical College", sector: "healthcare", loc: "bhandara", status: "ongoing", cover: img("latestProjects/latestp3.webp", "Government Medical College, Bhandara") }),
  p({ name: "Government Medical College, Hostels and Staff Quarters", shortName: "Govt. Medical College", sector: "healthcare", loc: "gondia", status: "ongoing" }),
  p({ name: "Government Medical College", sector: "healthcare", loc: "yamunanagar", status: "ongoing", cover: img("latestProjects/latestp5.webp", "Government Medical College, Yamunanagar"), gallery: [img("gallery/images02.webp", "Government Medical College, Yamunanagar, site view")] }),
  p({ name: "IT Park-3 Complex, including a five-star hotel and work premises", shortName: "IT Park-3", slug: "it-park-indore", sector: "commercial", loc: "indore", status: "ongoing", cover: img("latestProjects/latestp4.webp", "IT Park complex, Indore"), featured: true }),
  p({ name: "ESIC Hospital", slug: "esic-hospital-pune", sector: "healthcare", loc: "pune", status: "ongoing", cover: img("latestProjects/latestp6.webp", "ESIC Hospital, Pune"), gallery: [img("gallery/images03.webp", "ESIC Hospital, Pune, construction")] }),
  p({ name: "Delhi Transport Corporation Depot", shortName: "DTC Depot", slug: "dtc-depot-vasant-vihar", sector: "commercial", loc: "delhi", status: "ongoing", summary: "Depot development at Vasant Vihar.", cover: img("latestProjects/latestp7.webp", "Delhi Transport Corporation depot, Vasant Vihar") }),
  p({ name: "Guru Ghasidas Vishwavidyalaya", sector: "education", loc: "bilaspur", status: "ongoing", cover: img("latestProjects/latestp8.webp", "Guru Ghasidas Vishwavidyalaya, Bilaspur") }),
  p({ name: "Dream Valley Phase 3", sector: "residential", loc: "noida", status: "ongoing", cover: img("latestProjects/latestp9.webp", "Dream Valley Phase 3, Noida") }),
  p({ name: "Botanical Garden", sector: "recreational", loc: "noida", status: "ongoing" }),
  p({ name: "New State Judicial Academy", sector: "government", loc: "jabalpur", status: "ongoing", cover: img("gallery/jbp.webp", "State Judicial Academy, Jabalpur") }),
  p({ name: "Government Teaching Hospital Building", sector: "healthcare", loc: "singrauli", status: "ongoing", cover: img("gallery/g020.webp", "Government teaching hospital, Singrauli") }),
  p({ name: "Construction of 1,056 EWS houses under PMAY", shortName: "PMAY 1,056 EWS", slug: "pmay-ews-sambhaji-nagar", sector: "residential", loc: "sambhajinagar", status: "ongoing", cover: img("gallery/csn.webp", "PMAY housing, Chhatrapati Sambhaji Nagar") }),
  p({ name: "Railway works, Itwari–Nagbhir section", slug: "itwari-nagbhir-railway", sector: "railways", loc: "nagpur", status: "ongoing", cover: img("gallery/g019.webp", "Civil works and structures, Itwari–Nagbhir") }),
  p({ name: "NALCO 5th stream of alumina refinery", shortName: "NALCO 5th Stream", slug: "nalco-damanjodi", sector: "industrial", client: "NALCO", loc: "damanjodi", status: "ongoing", cover: web("nalco-damanjodi", "NALCO's alumina refinery at Damanjodi, Odisha, at sunset", "DRajkhowa", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:NALCO_Alumina_Refinery.jpg") }),
  p({ name: "Talcher Fertilizers", slug: "talcher-fertilizers", sector: "industrial", loc: "talcher", status: "ongoing", cover: img("insfrastructure/infra01.webp", "Talcher Fertilizers works") }),
  p({ name: "Excavation and loading of ash / ash loading silos", shortName: "Ash handling", slug: "sipat-ash-handling", sector: "industrial", loc: "sipat", status: "ongoing", cover: web("sipat-ash-handling", "Two 500 MW units of the NTPC power station at Sipat, Chhattisgarh", "Saket swagat sahoo", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:NTPC_(2_x_500)_units.jpg") }),
  p({ name: "Niwas Complex, Sector 17", slug: "niwas-complex-gandhinagar", sector: "residential", loc: "gandhinagar", status: "ongoing" }),

  /* ── completed (live presence map + gallery) ─────────────────────── */
  p({ name: "H.Q. Building, Western Region-II, NTPC, Sector 24", shortName: "NTPC WR-II HQ", slug: "ntpc-wr2-headquarters", sector: "government", client: "NTPC", loc: "navaRaipur", status: "completed", cover: img("gallery/g011.webp", "NTPC Western Region-II headquarters, Nava Raipur") }),
  p({ name: "Paryavas Bhawan", slug: "paryavas-bhawan", sector: "government", loc: "navaRaipur", status: "completed", cover: img("aboutimg/3429349.webp", "Paryavas Bhawan, Nava Raipur") }),
  p({ name: "Sevagram", sector: "recreational", loc: "navaRaipur", status: "completed", cover: img("gallery/g015.webp", "Sevagram, Nava Raipur") }),
  p({ name: "Housing (HIG, MIG and external development), Sectors 12 and 29", shortName: "Housing, Sectors 12 & 29", slug: "housing-nava-raipur", sector: "residential", loc: "navaRaipur", status: "completed" }),
  p({ name: "Inter State Bus Terminal", sector: "commercial", loc: "raipur", status: "completed", cover: img("gallery/g010.webp", "Inter State Bus Terminal, Raipur") }),
  p({ name: "Medical College Building", sector: "healthcare", loc: "ambikapur", status: "completed", cover: img("gallery/g013.webp", "Government Medical College, Ambikapur") }),
  p({ name: "NH-130, Bilaspur–Pathrapali road", slug: "nh130-bilaspur-pathrapali", sector: "roads-highways", loc: "bilaspur", status: "completed", cover: img("gallery/g07.webp", "NH-130 Bilaspur–Pathrapali road"), gallery: [img("insfrastructure/953123189.jpg", "NH-130 carriageway")] }),
  p({ name: "Railway track, Belsonda–Mahasamund", slug: "belsonda-mahasamund-railway", sector: "railways", loc: "arang", status: "completed", cover: img("insfrastructure/529769480.jpg", "Railway track between Belsonda and Mahasamund") }),
  p({ name: "Government of India Press Building, Minto Road", shortName: "GoI Press, Minto Road", slug: "goi-press-minto-road", scope: "Civil and electrical works", sector: "government", loc: "delhi", status: "completed", cover: img("gallery/g016.webp", "Government of India Press building, Minto Road") }),
  p({ name: "Visvesvaraya National Institute of Technology", shortName: "VNIT", slug: "vnit-nagpur", sector: "education", loc: "nagpur", status: "completed", cover: img("gallery/g02.webp", "VNIT, Nagpur") }),
  p({ name: "Rehabilitation and upgradation of NH-543, Deori–Amgaon–Gondia", shortName: "NH-543", slug: "nh543-deori-gondia", sector: "roads-highways", loc: "deori", status: "completed", cover: img("gallery/g06.webp", "NH-543 Deori–Amgaon–Gondia") }),
  p({ name: "Canal work including cross drainage (Nerla irrigation)", shortName: "Nerla canal", slug: "nerla-canal-bhandara", sector: "water", loc: "bhandara", status: "completed", cover: img("insfrastructure/291164480.jpg", "Nerla irrigation canal, Bhandara") }),
  p({ name: "Rehabilitation and upgradation, Teleibani–Sambalpur (NH-6)", shortName: "NH-6", slug: "nh6-teleibani-sambalpur", sector: "roads-highways", loc: "sambalpur", status: "completed", cover: img("gallery/g08.webp", "Teleibani–Sambalpur NH-6") }),
  p({ name: "NTPC Township", sector: "residential", client: "NTPC", loc: "darlipali", status: "completed", cover: img("gallery/g09.webp", "NTPC township, Darlipali") }),
  p({ name: "Birsa Munda Government Medical College and hospital upgradation", shortName: "Birsa Munda GMC", slug: "birsa-munda-gmc-shahdol", sector: "healthcare", loc: "shahdol", status: "completed", cover: img("gallery/g012.webp", "Birsa Munda Government Medical College, Shahdol") }),
  p({ name: "Government Medical College", slug: "gmc-singrauli", sector: "healthcare", loc: "singrauli", status: "completed", cover: img("gallery/sgmc.webp", "Government Medical College, Singrauli") }),
  p({ name: "Pradhan Mantri Awas Yojana, Phases 1 and 2", shortName: "PMAY Indore", slug: "pmay-indore", sector: "residential", loc: "indore", status: "completed" }),
  p({ name: "ICAI Building", sector: "commercial", loc: "noida", status: "completed" }),
  p({ name: "Demolition, land development and boundary wall repair", shortName: "Sindri land development", slug: "sindri-land-development", sector: "industrial", loc: "sindri", status: "completed", cover: web("sindri-land-development", "Aerial view of the fertiliser plant at Sindri, Jharkhand", "Xyzabc1817", "CC0", "https://commons.wikimedia.org/wiki/File:Sindrifertilizer2.jpg") }),

  /* ── profile only (status unconfirmed on the live site) ───────────── */
  p({ name: "Spent-fuel storage facility, Rajasthan Atomic Power Station", shortName: "RAPS spent-fuel facility", slug: "raps-rawatbhata", sector: "industrial", client: "NPCIL", loc: "rawatbhata", status: "unconfirmed", sources: ["profile"], verification: "client-approval", notes: "Sensitive facility. Publish only DVPL-approved public information; status unconfirmed." }),
  p({ name: "Government Medical College and Hospital", slug: "gmc-manendragarh", sector: "healthcare", loc: "manendragarh", status: "unconfirmed", sources: ["profile"], verification: "historical-profile", notes: "Profile only; status unconfirmed." }),
  p({ name: "Government Medical College and Hospital", slug: "gmc-janjgir-champa", sector: "healthcare", loc: "janjgir", status: "unconfirmed", sources: ["profile"], verification: "historical-profile", notes: "Profile only; status unconfirmed." }),
  p({ name: "Associated infrastructure, Gevra", slug: "gevra-infrastructure", sector: "industrial", loc: "gevra", status: "unconfirmed", cover: web("gevra-infrastructure", "Mining dumpers lined up at the Gevra opencast coal mine, Korba", "Meemoprasad", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:GEVRA_DUMPERS.jpg"), sources: ["profile"], verification: "historical-profile", notes: "Profile only; status unconfirmed." }),
];

export const SECTOR_LABEL: Record<Sector, string> = {
  government: "Government & institutional",
  education: "Education",
  healthcare: "Healthcare",
  commercial: "Commercial",
  residential: "Residential",
  "roads-highways": "Roads & highways",
  railways: "Railways",
  water: "Water & irrigation",
  industrial: "Industrial",
  recreational: "Culture & recreation",
};

export const getProject = (slug: string) => PROJECTS.find((x) => x.slug === slug);

export const relatedProjects = (pr: Project, k = 3) =>
  PROJECTS.filter((x) => x.slug !== pr.slug && x.cover)
    .map((x) => ({ x, score: (x.sector === pr.sector ? 2 : 0) + (x.stateCode === pr.stateCode ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((r) => r.x);

export const STATES = Array.from(new Set(PROJECTS.map((x) => x.state))).sort();
