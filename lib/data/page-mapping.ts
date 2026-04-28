/**
 * Page-to-ayah mapping for standard 604-page Medina Mushaf.
 * Loads from data/meta/pages.json if present, otherwise fetches from Al-Quran Cloud API.
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { QURAN_AYAH_RANGES } from "@/types/schema";

const META_URL = "https://api.alquran.cloud/v1/meta";

export interface PageAyahRef {
  surah: number;
  ayah: number;
}

export interface PageEntry {
  page: number;
  ayahs: PageAyahRef[];
}

function* allAyahs(): Generator<PageAyahRef> {
  for (let s = 1; s <= 114; s++) {
    const count = QURAN_AYAH_RANGES[s] ?? 0;
    for (let a = 1; a <= count; a++) {
      yield { surah: s, ayah: a };
    }
  }
}

function beforeOrEqual(a: PageAyahRef, b: PageAyahRef): boolean {
  return a.surah < b.surah || (a.surah === b.surah && a.ayah <= b.ayah);
}

async function buildFromApi(): Promise<PageEntry[]> {
  const res = await fetch(META_URL);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const data = (await res.json()) as {
    data?: { pages?: { references?: PageAyahRef[] } };
  };
  const refs = data?.data?.pages?.references;
  if (!refs || refs.length !== 604) {
    throw new Error("Invalid or missing page references");
  }

  const ayahList = Array.from(allAyahs());
  const pages: PageEntry[] = [];

  for (let p = 0; p < 604; p++) {
    const start = refs[p]!;
    const end = refs[p + 1] ?? { surah: 114, ayah: 7 };
    const ayahs = ayahList.filter(
      (a) => beforeOrEqual(start, a) && !beforeOrEqual(end, a)
    );
    pages.push({ page: p + 1, ayahs });
  }

  return pages;
}

let cachedPages: PageEntry[] | null = null;

export async function loadPageMapping(): Promise<PageEntry[]> {
  if (cachedPages) return cachedPages;

  const path = join(process.cwd(), "data", "meta", "pages.json");
  try {
    const raw = await readFile(path, "utf-8");
    const data = JSON.parse(raw) as PageEntry[];
    if (Array.isArray(data) && data.length === 604) {
      cachedPages = data;
      return cachedPages;
    }
  } catch {
    // File missing or invalid, build from API
  }

  cachedPages = await buildFromApi();
  return cachedPages;
}

export async function getAyahsForPage(pageNum: number): Promise<PageAyahRef[]> {
  const pages = await loadPageMapping();
  const entry = pages.find((p) => p.page === pageNum);
  return entry?.ayahs ?? [];
}

/** Get page number that contains the first ayah of a surah (1-114). */
export async function getPageForSurah(surahNum: number): Promise<number> {
  const pages = await loadPageMapping();
  const entry = pages.find((p) =>
    p.ayahs.some((a) => a.surah === surahNum && a.ayah === 1)
  );
  return entry?.page ?? 1;
}

/** Build surah -> first page mapping for jump. */
export async function getSurahToPageMap(): Promise<Map<number, number>> {
  const pages = await loadPageMapping();
  const map = new Map<number, number>();
  for (const p of pages) {
    for (const a of p.ayahs) {
      if (a.ayah === 1 && !map.has(a.surah)) {
        map.set(a.surah, p.page);
      }
    }
  }
  return map;
}

/** Juz start ayahs (surah:ayah) from standard division. */
const JUZ_STARTS = [
  { s: 1, a: 1 },
  { s: 2, a: 142 },
  { s: 2, a: 253 },
  { s: 3, a: 93 },
  { s: 4, a: 24 },
  { s: 4, a: 148 },
  { s: 5, a: 82 },
  { s: 6, a: 111 },
  { s: 7, a: 88 },
  { s: 8, a: 41 },
  { s: 9, a: 93 },
  { s: 11, a: 6 },
  { s: 12, a: 53 },
  { s: 15, a: 1 },
  { s: 17, a: 1 },
  { s: 18, a: 75 },
  { s: 21, a: 1 },
  { s: 23, a: 1 },
  { s: 25, a: 21 },
  { s: 27, a: 56 },
  { s: 29, a: 46 },
  { s: 33, a: 31 },
  { s: 36, a: 28 },
  { s: 39, a: 32 },
  { s: 41, a: 47 },
  { s: 46, a: 1 },
  { s: 51, a: 31 },
  { s: 58, a: 1 },
  { s: 67, a: 1 },
  { s: 78, a: 1 },
];

/** Get page number for each Juz start (1-30). */
export async function getJuzStartPages(): Promise<number[]> {
  const pages = await loadPageMapping();
  const result: number[] = [];
  for (const juzStart of JUZ_STARTS) {
    const entry = pages.find((p) =>
      p.ayahs.some((a) => a.surah === juzStart.s && a.ayah === juzStart.a)
    );
    result.push(entry?.page ?? 1);
  }
  return result;
}
