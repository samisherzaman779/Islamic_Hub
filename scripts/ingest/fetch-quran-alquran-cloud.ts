#!/usr/bin/env node
/**
 * Fetch complete Quran (Arabic + Urdu + English) from Al-Quran Cloud API
 * Merges: quran-uthmani (Arabic) + ur.maududi (Urdu) + en.sahih (English)
 *
 * Usage: npx tsx scripts/ingest/fetch-quran-alquran-cloud.ts
 */

import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { RawQuranAyah } from "../../types/schema";

const ROOT = process.cwd();
const OUTPUT = join(ROOT, "data", "raw", "quran.json");

const ARABIC_URL = "https://api.alquran.cloud/v1/quran/quran-uthmani";
const URDU_URL = "https://api.alquran.cloud/v1/quran/ur.maududi";
const ENGLISH_URL = "https://api.alquran.cloud/v1/quran/en.sahih";

interface AlQuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
}

interface AlQuranSurah {
  number: number;
  ayahs: AlQuranAyah[];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${url}`);
  return res.json() as Promise<T>;
}

async function main(): Promise<void> {
  console.log("Fetching Arabic Quran (Uthmani)...");
  const arabicRes = await fetchJson<{ data: { surahs: AlQuranSurah[] } }>(ARABIC_URL);

  console.log("Fetching Urdu translation (Maududi)...");
  const urduRes = await fetchJson<{ data: { surahs: AlQuranSurah[] } }>(URDU_URL);

  console.log("Fetching English translation (Sahih)...");
  const englishRes = await fetchJson<{ data: { surahs: AlQuranSurah[] } }>(ENGLISH_URL);

  const arabicSurahs = arabicRes.data.surahs;
  const urduSurahs = urduRes.data.surahs;
  const englishSurahs = englishRes.data.surahs;

  const ayahs: RawQuranAyah[] = [];

  for (let s = 0; s < arabicSurahs.length; s++) {
    const arSurah = arabicSurahs[s];
    const urSurah = urduSurahs[s];
    const enSurah = englishSurahs[s];
    if (!urSurah) continue;

    for (let a = 0; a < arSurah.ayahs.length; a++) {
      const arAyah = arSurah.ayahs[a];
      const urAyah = urSurah.ayahs[a];
      const enAyah = enSurah?.ayahs[a];
      const arabic = (arAyah.text ?? "").replace(/^\uFEFF/, "").trim();
      const urdu = (urAyah?.text ?? "").replace(/^\uFEFF/, "").trim();
      const english = (enAyah?.text ?? "").replace(/^\uFEFF/, "").trim();
      ayahs.push({
        surah: arSurah.number,
        ayah: arAyah.numberInSurah,
        arabic,
        urdu_translation: urdu,
        english_translation: english || undefined,
      });
    }
  }

  await mkdir(join(OUTPUT, ".."), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(ayahs, null, 2), "utf-8");

  console.log(`[OK] Saved ${ayahs.length} ayahs (Arabic + Urdu + English) to ${OUTPUT}`);
  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
