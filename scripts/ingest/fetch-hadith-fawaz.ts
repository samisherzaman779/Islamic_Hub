#!/usr/bin/env node
/**
 * Fetch authentic Hadith (Arabic + Urdu + English) from fawazahmed0/hadith-api
 *
 * Collections: Sahih Bukhari, Sahih Muslim, Sunan Abu Dawud, etc.
 * Merges Arabic + Urdu + English editions by hadith number.
 *
 * Usage: npx tsx scripts/ingest/fetch-hadith-fawaz.ts [collection]
 * Collections: bukhari | muslim | abudawud | tirmidhi | nasai | ibnmajah | malik | all
 *
 * Default: bukhari (Sahih Bukhari)
 */

import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { RawHadith } from "../../types/schema";

const ROOT = process.cwd();
const OUTPUT = join(ROOT, "data", "raw", "hadith.json");

const BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";

const COLLECTIONS: Record<string, { ara: string; urd: string; eng: string; name: string }> = {
  bukhari: { ara: "ara-bukhari", urd: "urd-bukhari", eng: "eng-bukhari", name: "Sahih Bukhari" },
  muslim: { ara: "ara-muslim", urd: "urd-muslim", eng: "eng-muslim", name: "Sahih Muslim" },
  abudawud: { ara: "ara-abudawud", urd: "urd-abudawud", eng: "eng-abudawud", name: "Sunan Abu Dawud" },
  tirmidhi: { ara: "ara-tirmidhi", urd: "urd-tirmidhi", eng: "eng-tirmidhi", name: "Jami at-Tirmidhi" },
  nasai: { ara: "ara-nasai", urd: "urd-nasai", eng: "eng-nasai", name: "Sunan an-Nasa'i" },
  ibnmajah: { ara: "ara-ibnmajah", urd: "urd-ibnmajah", eng: "eng-ibnmajah", name: "Sunan Ibn Majah" },
  malik: { ara: "ara-malik", urd: "urd-malik", eng: "eng-malik", name: "Muwatta Malik" },
};

interface HadithItem {
  hadithnumber: number;
  arabicnumber?: number;
  text: string;
  reference?: { book?: number };
}

interface HadithApiResponse {
  metadata?: { name?: string; section_details?: Record<string, { hadithnumber_first: number; hadithnumber_last: number }> };
  hadiths: HadithItem[];
}

function getBookForHadith(
  hadithNum: number,
  sectionDetails: Record<string, { hadithnumber_first: number; hadithnumber_last: number }> | undefined
): number {
  if (!sectionDetails) return 1;
  for (const [sectionId, range] of Object.entries(sectionDetails)) {
    if (sectionId === "0") continue;
    if (hadithNum >= range.hadithnumber_first && hadithNum <= range.hadithnumber_last) {
      return parseInt(sectionId, 10) || 1;
    }
  }
  return 1;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${url}`);
  return res.json() as Promise<T>;
}

async function fetchCollection(
  coll: { ara: string; urd: string; eng: string; name: string }
): Promise<RawHadith[]> {
  const [arabicRes, urduRes, englishRes] = await Promise.all([
    fetchJson<HadithApiResponse>(`${BASE}/${coll.ara}.json`),
    fetchJson<HadithApiResponse>(`${BASE}/${coll.urd}.json`),
    fetchJson<HadithApiResponse>(`${BASE}/${coll.eng}.json`).catch(() => ({ hadiths: [] })),
  ]);

  const arabicHadiths = arabicRes.hadiths ?? [];
  const urduHadiths = urduRes.hadiths ?? [];
  const englishHadiths = englishRes.hadiths ?? [];
  const sectionDetails = arabicRes.metadata?.section_details;

  const byNum = new Map<number, { arabic: string; urdu: string; english: string }>();
  for (const h of arabicHadiths) {
    byNum.set(h.hadithnumber, { arabic: (h.text ?? "").trim(), urdu: "", english: "" });
  }
  for (const h of urduHadiths) {
    const existing = byNum.get(h.hadithnumber);
    if (existing) existing.urdu = (h.text ?? "").trim();
    else byNum.set(h.hadithnumber, { arabic: "", urdu: (h.text ?? "").trim(), english: "" });
  }
  for (const h of englishHadiths) {
    const existing = byNum.get(h.hadithnumber);
    if (existing) existing.english = (h.text ?? "").trim();
    else byNum.set(h.hadithnumber, { arabic: "", urdu: "", english: (h.text ?? "").trim() });
  }

  const hadiths: RawHadith[] = [];
  for (const [hadithNum, { arabic, urdu, english }] of byNum.entries()) {
    if (hadithNum < 1 || (!arabic && !urdu && !english)) continue;
    const book = getBookForHadith(hadithNum, sectionDetails);
    hadiths.push({
      collection: coll.name,
      book: Math.max(1, book),
      hadith_number: hadithNum,
      /** Matn: prefer Arabic edition; else fall back so the record is not empty. */
      arabic: arabic || urdu || english,
      /** Never copy Arabic into Urdu — missing Urdu stays empty (English may still exist). */
      urdu_translation: urdu,
      english_translation: english?.trim() || undefined,
      reference: `${coll.name} ${book}:${hadithNum}`,
    });
  }
  hadiths.sort((a, b) => a.hadith_number - b.hadith_number);
  return hadiths;
}

async function main(): Promise<void> {
  const arg = (process.argv[2] ?? "bukhari").toLowerCase();
  const keys = arg === "all" ? Object.keys(COLLECTIONS) : [arg];

  for (const k of keys) {
    const coll = COLLECTIONS[k];
    if (!coll) {
      console.error(`Unknown: ${k}. Available: ${Object.keys(COLLECTIONS).join(", ")}, all`);
      process.exit(1);
    }
  }

  const allHadiths: RawHadith[] = [];
  for (const key of keys) {
    const coll = COLLECTIONS[key];
    if (!coll) continue;
    console.log(`Fetching ${coll.name} (Arabic + Urdu + English)...`);
    const hadiths = await fetchCollection(coll);
    allHadiths.push(...hadiths);
    console.log(`  → ${hadiths.length} hadiths`);
  }

  await mkdir(join(OUTPUT, ".."), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(allHadiths, null, 2), "utf-8");

  console.log(`[OK] Saved ${allHadiths.length} hadiths to ${OUTPUT}`);
  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
