/** Navigation, verticals, capabilities, contact, media and downloads. */

/**
 * Primary navigation, following the live site's menu groups
 * (Our Journey, Verticals, Projects, Media, Human resource) and labels.
 * "Testimonial" is left out: the live page has no attributable testimonials.
 */
export interface NavLink {
  label: string;
  href: string;
  children?: NavLink[];
}
export interface NavGroup {
  title: string;
  href: string;
  links: NavLink[];
  /** second column of the desktop menu: shortcuts into this group */
  more?: { title: string; links: NavLink[] };
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Our Journey",
    href: "/company/",
    links: [
      { label: "About Us", href: "/company/" },
      { label: "Director’s Desk", href: "/company/#directors-desk" },
      { label: "We Build", href: "/infrastructure/#we-build" },
      { label: "Our Team", href: "/company/#leadership" },
      { label: "Our Presence", href: "/#presence" },
      { label: "Our Clientele", href: "/company/#clients" },
    ],
    more: {
      title: "Company record",
      links: [
        { label: "Timeline since 1989", href: "/company/#history" },
        { label: "Quality and safety", href: "/quality/" },
        { label: "Downloads", href: "/downloads/" },
      ],
    },
  },
  {
    title: "Verticals",
    href: "/infrastructure/",
    links: [
      { label: "Infra", href: "/infrastructure/" },
      {
        label: "Realty",
        href: "/realty/",
        children: [
          { label: "Evaraa", href: "/realty/#evaraa" },
          { label: "31 Marina", href: "/realty/#marina" },
        ],
      },
      { label: "Mining", href: "/mining/" },
    ],
  },
  {
    title: "Projects",
    href: "/projects/",
    links: [
      { label: "Completed", href: "/projects/?status=completed" },
      { label: "Ongoing", href: "/projects/?status=ongoing" },
      { label: "Gallery", href: "/media/#gallery" },
    ],
    more: {
      title: "Landmark projects",
      links: [
        { label: "Chhattisgarh Vidhan Sabha", href: "/projects/chhattisgarh-vidhan-sabha/" },
        { label: "IIM Sambalpur", href: "/projects/iim-sambalpur/" },
        { label: "All India Institute of Ayurveda, Goa", href: "/projects/all-india-institute-of-ayurveda/" },
        { label: "IGNCA, New Delhi", href: "/projects/ignca-janpath/" },
      ],
    },
  },
  {
    title: "Media",
    href: "/media/",
    links: [
      { label: "Achievements", href: "/quality/#achievements" },
      { label: "Policy", href: "/quality/#policy" },
      { label: "Events", href: "/media/#events" },
    ],
    more: {
      title: "In the news",
      links: [
        { label: "Vidhan Sabha inauguration, 2025", href: "/projects/chhattisgarh-vidhan-sabha/" },
        { label: "CPWD second best project, 2021", href: "/projects/ignca-janpath/" },
      ],
    },
  },
  {
    title: "Human resource",
    href: "/careers/",
    links: [
      { label: "Life at DVPL", href: "/careers/" },
      { label: "Rewards Policy", href: "/careers/#recognition" },
      { label: "Opportunities", href: "/careers/#opportunities" },
    ],
    more: { title: "Apply", links: [{ label: "hr@dvplindia.com", href: "mailto:hr@dvplindia.com" }] },
  },
];

/** Flat list for the footer. */
export const NAV = [
  { label: "Company", href: "/company/" },
  { label: "Infrastructure", href: "/infrastructure/" },
  { label: "Realty", href: "/realty/" },
  { label: "Mining", href: "/mining/" },
  { label: "Projects", href: "/projects/" },
  { label: "Quality & HSE", href: "/quality/" },
  { label: "Media", href: "/media/" },
  { label: "Careers", href: "/careers/" },
  { label: "Contact", href: "/contact/" },
];

export const VERTICALS = [
  {
    id: "infra",
    index: "01",
    name: "Infrastructure",
    href: "/infrastructure/",
    line: "EPC for government buildings, campuses, hospitals, roads, railways, water and industry.",
    image: "/media/dvpl/landmarkProjectspic/landmark05.webp",
    imageAlt: "IIM Sambalpur permanent campus",
  },
  {
    id: "realty",
    index: "02",
    name: "Realty",
    href: "/realty/",
    line: "Homes and commercial destinations in Naya Raipur, Raipur and Satna, led by Evaraa.",
    image: "/media/dvpl/realestates/Evaraaimages_01.webp",
    imageAlt: "Evaraa by Dee Vee, illustrative render",
    imageNote: "Illustrative render (DVPL)",
  },
  {
    id: "mining",
    index: "03",
    name: "Mining",
    href: "/mining/",
    line: "The Putulpani iron ore block near Keonjhar, Odisha: 100.137 hectares.",
    image: "/media/dvpl/mining/m1img.jpg",
    imageAlt: "Iron ore landscape, Keonjhar region",
  },
] as const;

/** The nine areas the live site's "We Build" page describes. */
export const CAPABILITIES = [
  { id: "institutional", name: "Government & institutional buildings", text: "Legislative, administrative and office buildings for central and state agencies." },
  { id: "education", name: "Educational institutions", text: "Campuses for schools, universities and national institutes, several with GRIHA ratings." },
  { id: "healthcare", name: "Hospitals & medical colleges", text: "Teaching hospitals, medical colleges, hostels and staff quarters." },
  { id: "commercial", name: "Commercial & industrial", text: "Business districts, IT parks, transport terminals and plant works." },
  { id: "residential", name: "Residential construction", text: "Townships and housing, including PMAY and authority housing schemes." },
  { id: "roads", name: "Roads & highways", text: "Rehabilitation and upgradation of national highways." },
  { id: "railways", name: "Railways", text: "Track, bridges and associated civil works." },
  { id: "water", name: "Water supply & irrigation", text: "Canal works, cross drainage and supply systems." },
  { id: "electrification", name: "Electrification", text: "Power infrastructure for communities and industry." },
  { id: "recreational", name: "Culture & recreation", text: "Public, cultural and recreational spaces." },
];

export const EXECUTION = [
  { step: "01", name: "Tendering", text: "Business development and tendering teams qualify and price each opportunity." },
  { step: "02", name: "Planning & PMO", text: "A project management office runs buildings and infrastructure through execution." },
  { step: "03", name: "Procurement", text: "Central procurement and inventory management supply every site." },
  { step: "04", name: "Execution", text: "Site teams and 500+ subcontractors build to specification and schedule." },
  { step: "05", name: "Quality control", text: "An in-house civil laboratory and project QC under ISO 9001." },
  { step: "06", name: "Handover", text: "Delivered under ISO 14001 and 45001 environmental and safety systems." },
];

export const REALTY = {
  flagship: {
    name: "Evaraa",
    by: "Evaraa by Dee Vee",
    /** white lettering: dark backgrounds only */
    logo: { src: "/media/dvpl/realestates/evaraa-logo.webp", alt: "Evaraa, a serene way of life, by Dee Vee" },
    location: "Naya Raipur, Chhattisgarh",
    rera: "PCGRERA080725001945",
    amenities: ["Swimming pool", "Zen garden", "Pets park", "Splash play area", "Sports bar cabana"],
    images: ["/media/dvpl/realestates/Evaraaimages_01.webp", "/media/dvpl/realestates/Evaraaimages_02.webp", "/media/dvpl/realestates/Evaraaimages_04.webp"],
    note: "Images are illustrative and do not represent actual project visuals (DVPL).",
  },
  marina: {
    name: "31 Marina",
    location: "Sector 31, Naya Raipur",
    text: "Villas, apartments and commercial space around a lake.",
    /** DVPL's own filings with Chhattisgarh RERA (see docs/verification.md) */
    rera: "PCGRERA010926002151",
    area: "288,363 sq m approved layout",
    homes: "341 group housing buildings and 216 flats",
    completion: "17 August 2031",
    images: [
      { src: "/media/dvpl/realestates/31-marina-lakeside.webp", alt: "Render of 31 Marina: a curved lakeside building above a promenade", caption: "Lakeside commercial building" },
      { src: "/media/dvpl/realestates/31-marina-evening.webp", alt: "Render of 31 Marina: the lake and promenade in the evening", caption: "The lake, evening" },
      { src: "/media/dvpl/realestates/31-marina-towers.webp", alt: "Render of 31 Marina: apartment towers with planted balconies", caption: "Apartment towers" },
      { src: "/media/dvpl/realestates/31-marina-villas.webp", alt: "Render of 31 Marina: a row of white villas", caption: "Villas" },
    ],
    logo: { src: "/media/dvpl/realestates/31-marina-logo.webp", alt: "31 Marina by Dee Vee" },
  },
  pipeline: [
    { name: "Destination Center Motibagh", location: "Motibagh Chowk, Raipur", text: "A commercial enclave at Motibagh Chowk." },
    { name: "Destination Center Satna", location: "Satna, Madhya Pradesh", text: "A 13-storey mixed-use tower." },
  ],
  contact: { phones: ["+91 84629 78888", "+91 72474 05555"], email: "inforealestate@dvplindia.in" },
};

export const MINING = {
  name: "Putulpani Iron Ore Block",
  location: "About 25 km from Keonjhar, Odisha",
  area: "100.137 hectares",
  text: [
    "DVPL’s first mining venture is the Putulpani iron ore block in Keonjhar district, Odisha.",
    "The company states its intent to balance progress with preservation, with benchmarks in efficiency, safety and sustainability.",
  ],
  images: ["/media/dvpl/mining/m1img.jpg", "/media/dvpl/mining/m2img.jpg"],
};

export const OFFICES = [
  {
    type: "Head office",
    name: "Dee Vee House",
    lines: ["Moulshree Vihar", "Opp. Hotel Babylon, VIP Road", "Raipur, Chhattisgarh"],
    image: "/media/dvpl/dvhouse.webp",
  },
  {
    type: "Registered office",
    name: "Korba",
    lines: ["Power House Road", "Korba, Chhattisgarh 495678"],
  },
];

export const CONTACT = {
  general: "info@dvplindia.in",
  careers: "hr@dvplindia.com",
  realty: "inforealestate@dvplindia.in",
  hours: "Monday to Saturday, 9:00 am to 6:00 pm",
};

export const DOWNLOADS = [
  { name: "Company profile", type: "PDF", href: "https://www.dvplindia.in/DB/profile.pdf", note: "Hosted on dvplindia.in" },
  { name: "Evaraa brochure", type: "PDF", href: "https://www.dvplindia.in/Evarra_brochure.pdf", note: "Hosted on dvplindia.in. The live site asks for contact details first." },
  { name: "ISO certificates", type: "PDF", note: "To be supplied by DVPL" },
  { name: "Quality and HSE policies", type: "PDF", note: "To be supplied by DVPL" },
];

export interface MediaItem {
  date: string;
  kind: string;
  title: string;
  text: string;
  source: string;
  href?: string;
  /** a card shows a picture or, without one, its key figure */
  image?: { src: string; alt: string };
  figure?: string;
}

/** Newest first; the first is the lead story on /media. */
export const MEDIA: MediaItem[] = [
  { date: "2025-11-01", kind: "Inauguration", title: "New Chhattisgarh Vidhan Sabha inaugurated at Nava Raipur", text: "The Prime Minister inaugurated the new assembly building on the state’s 25th foundation day.", source: "pmo", href: "/projects/chhattisgarh-vidhan-sabha/" },
  { date: "2025", kind: "Milestone", title: "Turnover passes ₹1,000 crore", text: "DVPL’s timeline records turnover above ₹1,000 crore and more than 100 projects delivered.", source: "live", figure: "₹1,000 crore+" },
  { date: "2024", kind: "Recognition", title: "Employee recognition, 2024", text: "Best Performance, Punctuality and Food Services awards at the Raipur head office.", source: "live", href: "/careers/#recognition", image: { src: "/media/dvpl/employees/IMG-20251014-WA0001.webp", alt: "An employee receiving an award at the Raipur head office" } },
  { date: "2021", kind: "Award", title: "CPWD: second best project of 2021", text: "Indira Gandhi National Centre for the Arts, Janpath, New Delhi.", source: "live", href: "/projects/ignca-janpath/", image: { src: "/media/dvpl/landmarkProjectspic/landmark03.webp", alt: "Indira Gandhi National Centre for the Arts, Janpath" } },
];
