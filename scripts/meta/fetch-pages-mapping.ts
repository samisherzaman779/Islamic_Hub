#!/usr/bin/env node
/**
 * Build page-to-ayah mapping from Al-Quran Cloud API meta (standard 604-page Medina Mushaf)
 * Output: data/meta/pages.json
 *
 * Usage: npx tsx scripts/meta/fetch-pages-mapping.ts
 */

import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { QURAN_AYAH_RANGES } from "../../types/schema";

const ROOT = process.cwd();
const OUTPUT = join(ROOT, "data", "meta", "pages.json");
const META_URL = "https://api.alquran.cloud/v1/meta";

interface PageRef {
  surah: number;
  ayah: number;
}

function* allAyahs(): Generator<{ surah: number; ayah: number }> {
  for (let s = 1; s <= 114; s++) {
    const count = QURAN_AYAH_RANGES[s] ?? 0;
    for (let a = 1; a <= count; a++) {
      yield { surah: s, ayah: a };
    }
  }
}

function beforeOrEqual(
  a: { surah: number; ayah: number },
  b: { surah: number; ayah: number }
): boolean {
  return a.surah < b.surah || (a.surah === b.surah && a.ayah <= b.ayah);
}

async function main(): Promise<void> {
  console.log("Fetching meta from Al-Quran Cloud API...");
  const res = await fetch(META_URL);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  const data = (await res.json()) as {
    data?: { pages?: { references?: PageRef[] } };
  };
  const refs = data?.data?.pages?.references;
  if (!refs || refs.length !== 604) {
    throw new Error("Invalid or missing page references");
  }

  const ayahList = Array.from(allAyahs());
  const pages: Array<{ page: number; ayahs: Array<{ surah: number; ayah: number }> }> = [];

  for (let p = 0; p < 604; p++) {
    const start = refs[p]!;
    const end = refs[p + 1] ?? { surah: 114, ayah: 7 };
    const ayahs = ayahList.filter(
      (a) => beforeOrEqual(start, a) && !beforeOrEqual(end, a)
    );
    pages.push({ page: p + 1, ayahs });
  }

  await mkdir(join(OUTPUT, ".."), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(pages), "utf-8");
  console.log(`[OK] Saved ${pages.length} pages to ${OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
