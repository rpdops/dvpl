import type { Source } from "./types";

export const SOURCES: Record<string, Source> = {
  live: {
    id: "live",
    label: "DVPL live website (dvplindia.in), content audited from its client bundle",
    url: "https://www.dvplindia.in/",
    accessed: "2026-12-14",
  },
  profile: {
    id: "profile",
    label: "DVPL company profile (64-page PDF), as summarised in the VOINA brief",
    url: "https://www.dvplindia.in/DB/profile.pdf",
    accessed: "2026-12-14",
  },
  pmo: {
    id: "pmo",
    label: "PMO India: PM inaugurates the new building of Chhattisgarh Vidhan Sabha",
    url: "https://www.pmindia.gov.in/en/news_updates/pm-inaugurates-the-new-building-of-chhattisgarh-vidhansabha-at-nava-raipur-chhattisgarh/",
    accessed: "2026-12-14",
  },
  theprint: {
    id: "theprint",
    label: "ThePrint (PTI): Chhattisgarh's new Vidhan Sabha building",
    url: "https://theprint.in/india/chhattisgarhs-new-vidhan-sabha-building-a-blend-of-traditional-art-and-modern-engineering/2774518/",
    accessed: "2026-12-14",
  },
  commons: {
    id: "commons",
    label: "Wikimedia Commons: Chhattisgarh New Vidhan Sabha, Sector 19, Atal Nagar (Wikiuser829, CC BY-SA 4.0, 29 Oct 2025)",
    url: "https://commons.wikimedia.org/wiki/File:Chhattisgarh_New_Vidhan_Sabha,_Sector_19,_Atal_Nagar.jpg",
    accessed: "2026-12-14",
  },
  crisil: {
    id: "crisil",
    label: "CRISIL rating rationale, 4 Dec 2026 (as cited in the brief; original not yet inspected)",
    accessed: "2026-12-14",
  },
  mca: {
    id: "mca",
    label: "MCA company registry (CIN U45209CT2012PLC000382), as cited in the brief",
    accessed: "2026-12-14",
  },
};
