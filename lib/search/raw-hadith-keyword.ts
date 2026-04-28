/**
 * Full-text style search over `data/raw/hadith.json` (Sunni) and
 * `data/raw/hadith-jafri/*.json` when the vector index is empty or returns no hadith.
 * Tuned for **relevance**:
 *   phrase in English > whole-word English > substring English > Urdu/Arabic.
 * Multi-word queries avoid weak "any single token" rows when stronger matches exist.
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";

export type RawHadithRow = {
  collection: string;
  book: number;
  hadith_number: number;
  arabic: string;
  urdu_translation: string;
  english_translation: string;
  reference: string;
  sect?: "sunni" | "jafri";
};

let cache: RawHadithRow[] | null = null;
let loadError: string | null = null;

const EN_STOP = new Set([
  "the",
  "a",
  "an",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "must",
  "shall",
  "can",
  "of",
  "at",
  "by",
  "for",
  "with",
  "from",
  "into",
  "onto",
  "upon",
  "about",
  "through",
  "during",
  "before",
  "after",
  "above",
  "below",
  "between",
  "under",
  "again",
  "further",
  "then",
  "once",
  "here",
  "there",
  "when",
  "where",
  "why",
  "how",
  "all",
  "each",
  "both",
  "few",
  "more",
  "most",
  "other",
  "some",
  "such",
  "no",
  "nor",
  "not",
  "only",
  "own",
  "same",
  "so",
  "than",
  "too",
  "very",
  "just",
  "and",
  "but",
  "if",
  "or",
  "because",
  "as",
  "until",
  "while",
  "this",
  "that",
  "these",
  "those",
  "what",
  "which",
  "who",
  "whom",
  "it",
  "its",
  "in",
  "on",
  "to",
]);

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function englishWholeWord(haystack: string, token: string): boolean {
  const t = token.toLowerCase();
  if (t.length < 2) return false;
  if (/^[\u0600-\u06FF]+$/.test(token)) {
    return haystack.toLowerCase().includes(t);
  }
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(t)}(?:$|[^a-z0-9])`, "i");
  return re.test(haystack);
}

function isArabicScript(s: string): boolean {
  return /^[\u0600-\u06FF]{2,}$/.test(s);
}

export type RawHadithKeywordHit = {
  id: string;
  type: "hadith";
  arabic: string;
  urdu_translation: string;
  english_translation?: string;
  reference: string;
  score: number;
  collection: string;
  book: number;
  hadith_number: number;
  sect: "sunni" | "jafri";
  grade: string;
};

type Scored = { row: RawHadithRow; tier: number; points: number };

async function loadJafriDirRows(): Promise<RawHadithRow[]> {
  const dir = join(process.cwd(), "data", "raw", "hadith-jafri");
  let names: string[] = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    names = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".json"))
      .map((e) => e.name);
  } catch {
    return [];
  }
  const out: RawHadithRow[] = [];
  for (const name of names.sort()) {
    try {
      const raw = await readFile(join(dir, name), "utf-8");
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) continue;
      for (const item of parsed) {
        const r = item as Record<string, unknown>;
        const ar = String(r.arabic ?? "").trim();
        if (!ar) continue;
        const ur = String(r.urdu_translation ?? "").trim();
        const en = String(r.english_translation ?? r.english ?? "").trim();
        out.push({
          collection: String(r.collection ?? ""),
          book: Number(r.book) || 0,
          hadith_number: Number(r.hadith_number) || 0,
          arabic: ar,
          urdu_translation: ur,
          english_translation: en,
          reference: String(r.reference ?? ""),
          sect: "jafri",
        });
      }
    } catch {
      /* skip file */
    }
  }
  return out;
}

export async function loadRawHadithRows(): Promise<RawHadithRow[] | null> {
  if (cache) return cache;
  if (loadError) return null;
  const sunniPath = join(process.cwd(), "data", "raw", "hadith.json");
  let sunni: RawHadithRow[] = [];
  try {
    const sunniRaw = await readFile(sunniPath, "utf-8");
    const sunniParsed = JSON.parse(sunniRaw) as unknown;
    if (!Array.isArray(sunniParsed)) {
      loadError = "not_array";
      return null;
    }
    sunni = (sunniParsed as RawHadithRow[]).map((r) => ({
      ...r,
      sect: "sunni" as const,
    }));
  } catch {
    /* optional legacy file */
  }
  let jafri: RawHadithRow[] = [];
  try {
    jafri = await loadJafriDirRows();
  } catch {
    jafri = [];
  }
  if (sunni.length === 0 && jafri.length === 0) {
    loadError = "empty_corpus";
    return null;
  }
  cache = [...sunni, ...jafri];
  return cache;
}

/**
 * Per-token quality: 3 = whole-word English or strong script hit, 2 = substring EN, 1 = ur/ar only, 0 = miss
 */
function tokenMatchQuality(
  t: string,
  en: string,
  enL: string,
  urL: string,
  ar: string
): 0 | 1 | 2 | 3 {
  if (isArabicScript(t)) {
    const tl = t.toLowerCase();
    if (ar.includes(t) || urL.includes(tl) || enL.includes(tl)) return 3;
    return 0;
  }
  if (en && englishWholeWord(en, t)) return 3;
  if (enL.includes(t.toLowerCase())) return 2;
  if (urL.includes(t.toLowerCase()) || ar.toLowerCase().includes(t.toLowerCase())) return 1;
  return 0;
}

export async function searchRawHadithKeyword(
  query: string,
  limit: number
): Promise<RawHadithKeywordHit[]> {
  const trimmed = query?.trim() ?? "";
  if (trimmed.length < 2) return [];

  const simpleTokens = trimmed
    .toLowerCase()
    .replace(/[-–—]+/g, " ")
    .replace(/[^\w\u0600-\u06FF\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !EN_STOP.has(w));
  if (simpleTokens.length === 0) return [];

  const rows = await loadRawHadithRows();
  if (!rows?.length) return [];

  const phrase = simpleTokens.join(" ");
  const n = simpleTokens.length;
  const minForPartial = n <= 1 ? 1 : Math.max(2, Math.ceil(n * 0.75));

  const scored: Scored[] = [];

  for (const row of rows) {
    const arRow = (row.arabic ?? "").trim();
    const ur = stripUrduIfDuplicateOfArabic(
      (row.urdu_translation ?? "").trim(),
      arRow
    );
    const en = (row.english_translation ?? "").trim();
    if (!ur && !en) continue;
    const enL = en.toLowerCase();
    const urL = ur.toLowerCase();
    const ar = row.arabic;

    let tier: number;
    let points: number;

    if (phrase.length >= 4 && (enL.includes(phrase) || urL.includes(phrase))) {
      tier = 0;
      points = 1_000_000;
    } else {
      const q = simpleTokens.map((t) => tokenMatchQuality(t, en, enL, urL, ar));
      const minQ = Math.min(...q) as 0 | 1 | 2 | 3;
      const sumQ = q.reduce<number>((a, b) => a + b, 0);
      const hits = q.filter((x) => x > 0).length;

      if (minQ >= 3) {
        tier = 1;
        points = 500_000 + sumQ * 1_000;
      } else if (minQ >= 2) {
        tier = 2;
        points = 350_000 + sumQ * 800;
      } else if (minQ >= 1) {
        tier = 3;
        points = 200_000 + sumQ * 500;
      } else if (hits >= minForPartial) {
        tier = 5;
        points = 50_000 + hits * 200;
      } else {
        continue;
      }

      if (n >= 2) {
        const firstEn = enL.slice(0, Math.min(280, enL.length));
        for (const t of simpleTokens) {
          if (t.length >= 4 && !isArabicScript(t) && englishWholeWord(firstEn, t)) {
            points += 120;
          }
        }
      }
    }

    scored.push({ row, tier, points });
  }

  if (scored.length === 0) return [];

  const bestTier = Math.min(...scored.map((s) => s.tier));
  const hasStrong = bestTier <= 3;

  const eligible = hasStrong
    ? scored.filter((s) => s.tier <= 3)
    : scored.filter((s) => s.tier <= 5);

  const pool = (eligible.length > 0 ? eligible : scored).sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (b.points !== a.points) return b.points - a.points;
    const aLen = (a.row.english_translation ?? "").length;
    const bLen = (b.row.english_translation ?? "").length;
    if (aLen !== bLen) return aLen - bLen;
    return 0;
  });

  const out: RawHadithKeywordHit[] = [];
  const seen = new Set<string>();
  for (const { row, tier, points } of pool) {
    const key = row.reference;
    if (seen.has(key)) continue;
    seen.add(key);

    const arOut = (row.arabic ?? "").trim();
    const urOut = stripUrduIfDuplicateOfArabic(
      (row.urdu_translation ?? "").trim(),
      arOut
    );
    const enOut = (row.english_translation ?? "").trim();
    const primary = urOut || enOut;
    const rel = 1 - Math.min(6, tier) / 8;
    out.push({
      id: `raw-hadith:${row.reference}`.replace(/\s+/g, "-"),
      type: "hadith",
      arabic: row.arabic,
      urdu_translation: primary,
      english_translation: urOut && enOut ? enOut : undefined,
      reference: row.reference,
      score: 0.62 + 0.33 * rel + Math.min(0.03, points / 2_000_000),
      collection: row.collection,
      book: row.book,
      hadith_number: row.hadith_number,
      sect: row.sect ?? "sunni",
      grade: "Unknown",
    });
    if (out.length >= limit) break;
  }

  return out;
}
