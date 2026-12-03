// All names and figures here are fictional / illustrative — this is a concept project.

export const project = {
  name: "Alora Tower",
  developer: "Dune Meridian Developments",
  location: "Dubai Creek Harbour, Dubai",
  handover: "Q4 2029",
  storeys: 48,
  residences: 260,
  startingAED: 1_850_000,
};

export const TOTAL_FLOORS = project.storeys;
export const AED_PER_USD = 3.6725; // AED is pegged to the US dollar

export function formatAED(n: number) {
  if (n >= 1_000_000) return `AED ${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  return `AED ${Math.round(n / 1000)}K`;
}

export function formatUSD(aed: number) {
  const usd = aed / AED_PER_USD;
  if (usd >= 1_000_000) return `≈ $${(usd / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  return `≈ $${Math.round(usd / 1000)}K`;
}

export type Room = { name: string; x: number; y: number; w: number; h: number };

export type Unit = {
  key: string;
  name: string;
  short: string;
  sizeSqft: [number, number];
  floors: [number, number];
  fromAED: number;
  count: number;
  view: string;
  blurb: string;
  rooms: Room[]; // drawn on a 100 x 60 grid
};

export const units: Unit[] = [
  {
    key: "1br",
    name: "One Bedroom",
    short: "1 BR",
    sizeSqft: [780, 920],
    floors: [4, 18],
    fromAED: 1_850_000,
    count: 120,
    view: "Creek & park",
    blurb:
      "Open-plan living with floor-to-ceiling glass, a full-width balcony and a walk-in wardrobe. Ideal first investment or city base.",
    rooms: [
      { name: "Living & Dining", x: 0, y: 0, w: 52, h: 38 },
      { name: "Kitchen", x: 52, y: 0, w: 22, h: 20 },
      { name: "Bath", x: 74, y: 0, w: 26, h: 20 },
      { name: "Bedroom", x: 52, y: 20, w: 48, h: 40 },
      { name: "Balcony", x: 0, y: 38, w: 52, h: 22 },
    ],
  },
  {
    key: "2br",
    name: "Two Bedroom",
    short: "2 BR",
    sizeSqft: [1250, 1480],
    floors: [19, 32],
    fromAED: 2_900_000,
    count: 84,
    view: "Creek & Downtown skyline",
    blurb:
      "Corner layouts with dual-aspect light, an ensuite master and a separate guest bath. Above AED 2M, so eligible for the 10-year Golden Visa.",
    rooms: [
      { name: "Living & Dining", x: 0, y: 0, w: 44, h: 36 },
      { name: "Kitchen", x: 44, y: 0, w: 20, h: 18 },
      { name: "Bath", x: 44, y: 18, w: 20, h: 18 },
      { name: "Master Bedroom", x: 64, y: 0, w: 36, h: 30 },
      { name: "Bedroom 2", x: 64, y: 30, w: 36, h: 30 },
      { name: "Balcony", x: 0, y: 36, w: 44, h: 24 },
      { name: "Entry & Storage", x: 44, y: 36, w: 20, h: 24 },
    ],
  },
  {
    key: "3br",
    name: "Three Bedroom",
    short: "3 BR",
    sizeSqft: [1900, 2250],
    floors: [33, 44],
    fromAED: 4_600_000,
    count: 48,
    view: "Burj Khalifa & sanctuary",
    blurb:
      "Family residences with a maid's room, a separate dining area and a wraparound terrace facing the Burj Khalifa.",
    rooms: [
      { name: "Living", x: 0, y: 0, w: 40, h: 34 },
      { name: "Dining", x: 40, y: 0, w: 22, h: 20 },
      { name: "Kitchen", x: 40, y: 20, w: 22, h: 14 },
      { name: "Master Suite", x: 62, y: 0, w: 38, h: 28 },
      { name: "Bedroom 2", x: 62, y: 28, w: 38, h: 16 },
      { name: "Bedroom 3", x: 62, y: 44, w: 38, h: 16 },
      { name: "Maid's Room", x: 40, y: 34, w: 22, h: 12 },
      { name: "Baths", x: 40, y: 46, w: 22, h: 14 },
      { name: "Terrace", x: 0, y: 34, w: 40, h: 26 },
    ],
  },
  {
    key: "ph",
    name: "Sky Penthouse",
    short: "Penthouse",
    sizeSqft: [4800, 6200],
    floors: [45, 48],
    fromAED: 14_500_000,
    count: 8,
    view: "360° panorama",
    blurb:
      "Only eight homes, two per floor. Private pool terraces, a show kitchen and a family room, with direct lift access to the sky deck.",
    rooms: [
      { name: "Grand Living", x: 0, y: 0, w: 46, h: 32 },
      { name: "Dining", x: 46, y: 0, w: 20, h: 18 },
      { name: "Show Kitchen", x: 46, y: 18, w: 20, h: 14 },
      { name: "Master Suite", x: 66, y: 0, w: 34, h: 30 },
      { name: "Bed 2", x: 66, y: 30, w: 17, h: 30 },
      { name: "Bed 3", x: 83, y: 30, w: 17, h: 30 },
      { name: "Family Room", x: 46, y: 32, w: 20, h: 14 },
      { name: "Study", x: 46, y: 46, w: 20, h: 14 },
      { name: "Pool Terrace", x: 0, y: 32, w: 46, h: 28 },
    ],
  },
];

export type StoryPanel = {
  key: string;
  eyebrow: string;
  title: string;
  body: string;
  facts?: [string, string][];
  floors?: [number, number];
  crown?: boolean;
};

export const storyPanels: StoryPanel[] = [
  {
    key: "rise",
    eyebrow: "01 · The rise",
    title: "Forty-eight storeys, turning toward the light",
    body:
      "Each floor plate rotates slightly as the tower climbs, so every residence gets its own angle on the Creek, the sanctuary and the Downtown skyline. Keep scrolling to watch it go up.",
    facts: [
      ["Storeys", "48"],
      ["Residences", "260"],
      ["Handover", "Q4 2029"],
    ],
  },
  ...units.map<StoryPanel>((u, i) => ({
    key: u.key,
    eyebrow: `0${i + 2} · Floors ${u.floors[0]}–${u.floors[1]}`,
    title: u.name,
    body: u.blurb,
    facts: [
      ["Size", `${u.sizeSqft[0].toLocaleString()}–${u.sizeSqft[1].toLocaleString()} sq ft`],
      ["From", formatAED(u.fromAED)],
      ["Views", u.view],
    ],
    floors: u.floors,
  })),
  {
    key: "amenities",
    eyebrow: "06 · Podium & sky deck",
    title: "Life at the base and the crown",
    body:
      "The three-level podium holds an infinity pool, gym, padel court and kids' garden. At the top, a residents-only sky deck looks out over the whole of Dubai.",
    facts: [
      ["Podium", "Levels 1–3"],
      ["Sky deck", "Level 48"],
      ["Amenities", "20+"],
    ],
    floors: [1, 3],
    crown: true,
  },
];

export const amenities = [
  { name: "Infinity pool", where: "Podium L3", text: "A 40 m pool on the edge of the podium, facing the Creek." },
  { name: "Gym & yoga studio", where: "Podium L2", text: "Full strength and cardio floor, a stretching deck and a yoga studio." },
  { name: "Padel court", where: "Podium L3", text: "A shaded court with evening lighting." },
  { name: "Kids' splash garden", where: "Podium L1", text: "A shaded water-play garden and indoor play room." },
  { name: "Co-working lounge", where: "Podium L2", text: "Bookable meeting rooms and quiet desks for residents." },
  { name: "Sky deck & lounge", where: "Level 48", text: "Residents-only terrace and lounge at the crown." },
  { name: "Concierge & valet", where: "Lobby", text: "24/7 concierge, valet parking and parcel lockers." },
  { name: "Creek promenade", where: "Ground", text: "Direct access to the waterfront walk and cycle track." },
];

export const locations = [
  { name: "Creek Harbour Marina", time: "2 min walk", x: 54, y: 52 },
  { name: "Ras Al Khor Sanctuary", time: "5 min", x: 70, y: 74 },
  { name: "Dubai Intl Airport (DXB)", time: "10 min", x: 84, y: 22 },
  { name: "Downtown & Burj Khalifa", time: "12 min", x: 22, y: 66 },
  { name: "The Dubai Mall", time: "13 min", x: 16, y: 76 },
  { name: "Dubai Marina", time: "30 min", x: 4, y: 92 },
];

export const paymentPlan = [
  { pct: 20, label: "On booking", detail: "10% at reservation, 10% within 60 days" },
  { pct: 50, label: "During construction", detail: "Five 10% instalments tied to build progress" },
  { pct: 30, label: "On handover", detail: "Final payment at key handover, Q4 2029" },
];

export const investment = [
  { value: "6–7%", label: "Est. gross rental yield", note: "Illustrative, based on area averages" },
  { value: "0%", label: "Annual property tax", note: "No yearly property or income tax" },
  { value: "10 yr", label: "Golden Visa eligible", note: "For property worth AED 2M or more" },
  { value: "100%", label: "Freehold ownership", note: "Open to buyers of all nationalities" },
];
