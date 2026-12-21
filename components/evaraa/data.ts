import { REALTY } from "@/content/site";

/* ════════════════════════════════════════════════════════════════════
   Evaraa: every number and path the interactive page uses lives here.
   Swap in DVPL's real address, floor count, unit sizes, prices,
   availability and photography without touching the components.
   Placeholder values are marked TODO.
   ════════════════════════════════════════════════════════════════════ */

export type HomeCode = "A" | "B" | "C" | "D";
export type Bhk = "3 BHK" | "4 BHK";
export type Side = "City side" | "Garden side";

export type HomeType = {
  code: HomeCode;
  bhk: Bhk;
  side: Side;
  /** compass facing of the living room */
  facing: string;
  view: string;
  carpetSqft: number;
  balconySqft: number;
  /** shown as-is; a placeholder until DVPL publishes prices */
  price: string;
  highlight: string;
  /** colour on the floor plate */
  tint: string;
};

export type Photo = { src: string; title: string; line: string };
export type TourStep =
  | { kind: "photo" | "room"; photo: number; eyebrow: string; seconds: number }
  | { kind: "tower"; eyebrow: string; title: string; line: string; seconds: number }
  | { kind: "floor"; floor: number; eyebrow: string; title: string; line: string; seconds: number }
  | { kind: "home"; floor: number; home: HomeCode; eyebrow: string; title: string; line: string; seconds: number }
  | { kind: "end"; eyebrow: string; title: string; line: string; seconds: number };

export type EvaraaConfig = typeof EVARAA;

export const EVARAA = {
  name: REALTY.flagship.name,
  wordmark: "EVARAA",
  byline: "BY DVPL · RAIPUR",
  tagline: "A serene way of life, above Naya Raipur.",
  developer: "Dee Vee Projects Limited",
  /** TODO: exact site address from DVPL */
  address: "Naya Raipur, Chhattisgarh (exact address to be confirmed)",
  rera: REALTY.flagship.rera,
  amenities: REALTY.flagship.amenities,
  /** residential floors, numbered 1..floors */
  floors: 20,
  /** floor that the picker opens on */
  defaultFloor: 14,
  homes: [
    {
      code: "A",
      bhk: "3 BHK",
      side: "City side",
      facing: "East",
      view: "City skyline",
      carpetSqft: 1685,
      balconySqft: 186,
      price: "Price on request",
      highlight: "A corner living room with windows on two sides, so morning light crosses the whole home. The kitchen closes off from the dining room with a sliding wall.",
      tint: "#c9a46a",
    },
    {
      code: "B",
      bhk: "3 BHK",
      side: "Garden side",
      facing: "North",
      view: "Central garden",
      carpetSqft: 1640,
      balconySqft: 172,
      price: "Price on request",
      highlight: "Every bedroom looks over the central garden. The deep balcony runs the full width of the living and dining rooms.",
      tint: "#8fae8b",
    },
    {
      code: "C",
      bhk: "4 BHK",
      side: "Garden side",
      facing: "West",
      view: "Garden and sunset",
      carpetSqft: 2240,
      balconySqft: 248,
      price: "Price on request",
      highlight: "A west-facing living room that catches the last of the evening sun. The fourth bedroom has its own entrance and can work as a study or guest suite.",
      tint: "#b98a7a",
    },
    {
      code: "D",
      bhk: "4 BHK",
      side: "City side",
      facing: "South",
      view: "City and boulevard",
      carpetSqft: 2310,
      balconySqft: 262,
      price: "Price on request",
      highlight: "The largest home on the floor: a wraparound balcony on two sides and a principal suite with a walk-in wardrobe. Bedrooms and living spaces sit in separate wings.",
      tint: "#7f97b5",
    },
  ] satisfies HomeType[],
  /**
   * Availability. Each home is sold or available by a seeded hash, so it is
   * the same on every load. `sold` overrides the hash for a floor (an empty
   * list means all four are available). TODO: replace with DVPL's inventory.
   */
  availability: {
    seed: 1945,
    /** share of homes sold, 0..1 */
    soldShare: 0.32,
    sold: {
      14: ["B"],
      19: [],
    } as Record<number, HomeCode[]>,
  },
  /** the evening slider */
  evening: { start: 17 * 60 + 15, end: 18 * 60 + 30 },
  /** TODO: travel times are indicative and need confirming */
  location: {
    caption: "Prime Raipur location — seamless connectivity to the city",
    lines: [
      ["Swami Vivekananda Airport", "Indicative 20 min"],
      ["Raipur city centre", "Indicative 35 min"],
      ["Mantralaya, Naya Raipur", "Indicative 15 min"],
      ["Jungle Safari, Naya Raipur", "Indicative 15 min"],
    ] as [string, string][],
  },
  /**
   * Pictures. The three renders are DVPL's own (illustrative). The interiors
   * are stock photographs standing in until DVPL supplies its own: see
   * public/media/dvpl/realestates/evaraa-interiors/SOURCES.md. TODO.
   */
  images: {
    logo: REALTY.flagship.logo.src,
    tower: "/media/dvpl/realestates/Evaraaimages_01.webp",
    plaza: "/media/dvpl/realestates/Evaraaimages_02.webp",
    aerial: "/media/dvpl/realestates/Evaraaimages_04.webp",
  },
  renders: [
    { src: "/media/dvpl/realestates/Evaraaimages_01.webp", title: "Evaraa at dusk", line: "The towers from the boulevard, as the lights come on." },
    { src: "/media/dvpl/realestates/Evaraaimages_02.webp", title: "The plaza", line: "A clock tower, lawns and a drop-off court at the entrance." },
    { src: "/media/dvpl/realestates/Evaraaimages_04.webp", title: "From above", line: "Water gardens, courts and lawns run between the towers." },
  ] as Photo[],
  /** room photographs shown inside a home and on the tour (stand-ins, see above) */
  rooms: [
    { src: "/media/dvpl/realestates/evaraa-interiors/living.webp", title: "Living room", line: "Living, dining and kitchen open into one another along the glass." },
    { src: "/media/dvpl/realestates/evaraa-interiors/kitchen.webp", title: "Kitchen", line: "An island kitchen with room for two to cook." },
    { src: "/media/dvpl/realestates/evaraa-interiors/dining.webp", title: "Dining", line: "A table for six beside the balcony doors." },
    { src: "/media/dvpl/realestates/evaraa-interiors/master.webp", title: "Principal bedroom", line: "The principal suite looks out over the city." },
    { src: "/media/dvpl/realestates/evaraa-interiors/bedroom.webp", title: "Bedroom", line: "Every bedroom has a full-height window." },
    { src: "/media/dvpl/realestates/evaraa-interiors/bath.webp", title: "Bathroom", line: "Walk-in shower and a long vanity." },
    { src: "/media/dvpl/realestates/evaraa-interiors/lounge.webp", title: "Lounge", line: "Morning light across the lounge." },
  ] as Photo[],
  /**
   * The guided tour: real renders and photographs cut together with flights
   * through the 3D tower. Edit, reorder or drop chapters here.
   */
  tour: [
    { kind: "photo", photo: 0, eyebrow: "Arrival", seconds: 7 },
    { kind: "tower", eyebrow: "The tower", title: "Twenty floors above Naya Raipur", line: "Four homes on every floor, 3 and 4 BHK, with a balcony off every living room.", seconds: 8 },
    { kind: "photo", photo: 1, eyebrow: "The plaza", seconds: 6.5 },
    { kind: "photo", photo: 2, eyebrow: "The grounds", seconds: 6.5 },
    { kind: "floor", floor: 14, eyebrow: "Floor 14", title: "Four homes. On every floor.", line: "Lift the floors away and the homes are laid out around the lift core.", seconds: 8 },
    { kind: "home", floor: 14, home: "A", eyebrow: "Floor 14 · Home A", title: "Step inside", line: "A corner 3 BHK on the city side, with windows on two sides.", seconds: 7.5 },
    { kind: "room", photo: 0, eyebrow: "Home A", seconds: 6 },
    { kind: "room", photo: 1, eyebrow: "Home A", seconds: 5.5 },
    { kind: "room", photo: 3, eyebrow: "Home A", seconds: 5.5 },
    { kind: "room", photo: 5, eyebrow: "Home A", seconds: 5.5 },
    { kind: "end", eyebrow: "Evaraa", title: "See it for yourself", line: "Pick any floor and home, or come and see the show flat.", seconds: 0 },
  ] as TourStep[],
  note: REALTY.flagship.note,
};

/* ── helpers ────────────────────────────────────────────────────────── */

export const SQM = 0.09290304;
export const toSqm = (sqft: number) => Math.round(sqft * SQM * 10) / 10;
export const fmt = (n: number) => n.toLocaleString("en-IN");

export const HOME_CODES = EVARAA.homes.map((h) => h.code) as HomeCode[];
export const getHome = (code: HomeCode): HomeType => EVARAA.homes.find((h) => h.code === code) ?? EVARAA.homes[0];

/** small deterministic hash → 0..1 */
function hash01(a: number, b: number, seed: number) {
  let h = (a * 374761393 + b * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function isSold(floor: number, code: HomeCode): boolean {
  const { sold, seed, soldShare } = EVARAA.availability;
  if (sold[floor]) return sold[floor].includes(code);
  return hash01(floor, HOME_CODES.indexOf(code) + 1, seed) < soldShare;
}

export function floorStats(floor: number) {
  const sold = HOME_CODES.filter((c) => isSold(floor, c)).length;
  return { sold, available: HOME_CODES.length - sold, total: HOME_CODES.length };
}

/** minutes since midnight → "5:42 pm" */
export function clock(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${String(m).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
}
