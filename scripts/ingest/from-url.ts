#!/usr/bin/env node
/**
 * Quran Data Ingestion from URL
 *
 * Fetches JSON from a Quran API URL and saves to data/raw/quran.json
 * in the format required by the preprocessing pipeline.
 *
 * Usage: npx tsx scripts/ingest/from-url.ts <url>
 *
 * Example URLs:
 * - Tanzil-style: https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/urdu/maududi.json
 * - Or any API returning { surah, ayah/verse, arabic, urdu_translation } format
 */

import { writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { RawQuranAyah } from "../../types/schema";

const ROOT = process.cwd();
const OUTPUT = join(ROOT, "data", "raw", "quran.json");

interface GenericAyah {
  surah?: number;
  chapter?: number;
  ayah?: number;
  verse?: number;
  number?: number;
  arabic?: string;
  text?: string;
  urdu_translation?: string;
  translation?: string;
  [key: string]: unknown;
}

function mapToRawAyah(item: GenericAyah, index: number): RawQuranAyah | null {
  const surah = item.surah ?? item.chapter ?? 1;
  const ayah = item.ayah ?? item.verse ?? item.number ?? index + 1;
  const arabic = item.arabic ?? item.text ?? "";
  const urdu = item.urdu_translation ?? item.translation ?? "";

  if (!arabic || !urdu) return null;

  return { surah, ayah, arabic, urdu_translation: urdu };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const url = args.find((a) => !a.startsWith("--"));
  const outputArg = args.find((a) => a.startsWith("--output="));

  const outputPath = outputArg
    ? resolve(ROOT, outputArg.split("=")[1])
    : OUTPUT;

  if (!url) {
    console.error("Usage: npx tsx scripts/ingest/from-url.ts <url>");
    console.error("Example: npx tsx scripts/ingest/from-url.ts https://example.com/quran-urdu.json");
    process.exit(1);
  }

  console.log(`Fetching from: ${url}`);

  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Fetch failed: ${res.status} ${res.statusText}`);
    process.exit(1);
  }

  const data = await res.json();

  // Handle various API response shapes
  let items: GenericAyah[] = [];
  if (Array.isArray(data)) {
    items = data;
  } else if (Array.isArray(data.ayahs)) {
    items = data.ayahs;
  } else if (Array.isArray(data.quran)) {
    items = data.quran;
  } else if (data.data?.ayahs) {
    items = data.data.ayahs;
  } else if (typeof data === "object" && data.surahs) {
    // Flatten surahs array: [{ ayahs: [...] }, ...]
    items = (data.surahs as Array<{ ayahs?: GenericAyah[] }>).flatMap(
      (s, i) =>
        (s.ayahs ?? []).map((a: GenericAyah) => ({
          ...a,
          surah: a.surah ?? i + 1,
        }))
    );
  }

  const ayahs = items
    .map((item, i) => mapToRawAyah(item, i))
    .filter((a): a is RawQuranAyah => a != null);

  if (ayahs.length === 0) {
    console.error("No valid ayahs found. Check URL response format.");
    console.error("Expected: array of { surah, ayah, arabic, urdu_translation }");
    process.exit(1);
  }

  await mkdir(join(outputPath, ".."), { recursive: true });
  await writeFile(outputPath, JSON.stringify(ayahs, null, 2), "utf-8");

  console.log(`[OK] Saved ${ayahs.length} ayahs to ${outputPath}`);
  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
