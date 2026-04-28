/**
 * Prophets (Anbiya) — Base list of 25 prophets mentioned in the Quran
 * Source: Quran (primary), authentic Islamic scholarship
 * Used for data ingestion pipeline
 */

export interface ProphetBase {
  id: string;
  name: string;
  arabic: string;
  /** Alternate names for search (English/Urdu) */
  aliases?: string[];
  /** Father's prophet id (for family relations) */
  fatherId?: string;
  /** People/community they were sent to */
  qawm?: string;
  /** Location(s) associated */
  locations?: string[];
  /** Order in prophetic lineage (approximate) */
  order?: number;
}

export const PROPHETS_LIST: ProphetBase[] = [
  { id: "adam", name: "Adam", arabic: "آدم", order: 1 },
  { id: "idris", name: "Idris", arabic: "إدريس", fatherId: "adam", order: 2 },
  { id: "nuh", name: "Nuh", arabic: "نوح", aliases: ["Noah"], qawm: "People of Nuh", locations: ["Mesopotamia"], order: 3 },
  { id: "hud", name: "Hud", arabic: "هود", qawm: "Ad", locations: ["Yemen", "Al-Ahqaf"], order: 4 },
  { id: "salih", name: "Salih", arabic: "صالح", qawm: "Thamud", locations: ["Al-Hijr", "Mada'in Salih"], order: 5 },
  { id: "ibrahim", name: "Ibrahim", arabic: "إبراهيم", aliases: ["Abraham"], fatherId: "nuh", locations: ["Makkah", "Palestine", "Iraq"], order: 6 },
  { id: "lut", name: "Lut", arabic: "لوط", aliases: ["Lot"], qawm: "People of Lut", locations: ["Sodom"], order: 7 },
  { id: "ismail", name: "Isma'il", arabic: "إسماعيل", aliases: ["Ishmael"], fatherId: "ibrahim", locations: ["Makkah"], order: 8 },
  { id: "ishaq", name: "Ishaq", arabic: "إسحاق", aliases: ["Isaac"], fatherId: "ibrahim", locations: ["Palestine"], order: 9 },
  { id: "yaqub", name: "Yaqub", arabic: "يعقوب", aliases: ["Jacob"], fatherId: "ishaq", locations: ["Egypt", "Palestine"], order: 10 },
  { id: "yusuf", name: "Yusuf", arabic: "يوسف", aliases: ["Joseph"], fatherId: "yaqub", locations: ["Egypt"], order: 11 },
  { id: "ayyub", name: "Ayyub", arabic: "أيوب", aliases: ["Job"], locations: ["Palestine"], order: 12 },
  { id: "shuayb", name: "Shu'ayb", arabic: "شعيب", qawm: "Madyan", locations: ["Madyan"], order: 13 },
  { id: "musa", name: "Musa", arabic: "موسى", aliases: ["Moses"], locations: ["Egypt", "Sinai"], order: 14 },
  { id: "harun", name: "Harun", arabic: "هارون", aliases: ["Aaron"], locations: ["Egypt", "Sinai"], order: 15 },
  { id: "dhul-kifl", name: "Dhu'l-Kifl", arabic: "ذو الكفل", order: 16 },
  { id: "dawud", name: "Dawud", arabic: "داود", aliases: ["David"], locations: ["Palestine"], order: 17 },
  { id: "sulayman", name: "Sulayman", arabic: "سليمان", aliases: ["Solomon"], fatherId: "dawud", locations: ["Palestine"], order: 18 },
  { id: "ilyas", name: "Ilyas", arabic: "إلياس", aliases: ["Elijah"], qawm: "People of Ilyas", order: 19 },
  { id: "alyasa", name: "Alyasa'", arabic: "اليسع", aliases: ["Elisha"], order: 20 },
  { id: "yunus", name: "Yunus", arabic: "يونس", aliases: ["Jonah"], qawm: "People of Nīnawā", locations: ["Nineveh"], order: 21 },
  { id: "zakariya", name: "Zakariya", arabic: "زكريا", aliases: ["Zechariah"], locations: ["Palestine"], order: 22 },
  { id: "yahya", name: "Yahya", arabic: "يحيى", aliases: ["John"], fatherId: "zakariya", locations: ["Palestine"], order: 23 },
  { id: "isa", name: "Isa", arabic: "عيسى", aliases: ["Jesus"], locations: ["Palestine"], order: 24 },
  {
    id: "prophet-muhammad",
    name: `Muhammad \uFDFA`,
    arabic: "محمد",
    aliases: ["Ahmad"],
    qawm: "All mankind",
    locations: ["Makkah", "Madinah"],
    order: 25,
  },
];

export function getProphetById(id: string): ProphetBase | undefined {
  return PROPHETS_LIST.find((p) => p.id === id);
}

export function slugifyProphetId(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
