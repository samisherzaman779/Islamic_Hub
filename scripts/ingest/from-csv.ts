#!/usr/bin/env node
/**
 * Quran/Hadith Data Ingestion from CSV
 *
 * Parses CSV and maps columns to RawQuranAyah or RawHadith format.
 * User can specify column mapping via headers or --map flag.
 *
 * Usage: npx tsx scripts/ingest/from-csv.ts <path> [--type=quran|hadith] [--output=<path>]
 *
 * CSV for Quran: columns surah, ayah, arabic, urdu_translation (or aliases)
 * CSV for Hadith: columns collection, book, hadith_number, arabic, urdu_translation, reference
 */

import { readFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parse } from "csv-parse/sync";
import type { RawQuranAyah, RawHadith } from "../../types/schema";

const ROOT = process.cwd();
const DEFAULT_QURAN_OUTPUT = join(ROOT, "data", "raw", "quran.json");
const DEFAULT_HADITH_OUTPUT = join(ROOT, "data", "raw", "hadith.json");

type IngestType = "quran" | "hadith";

const QURAN_COLUMN_ALIASES: Record<string, string> = {
  surah: "surah",
  chapter: "surah",
  surat: "surah",
  ayah: "ayah",
  verse: "ayah",
  number: "ayah",
  arabic: "arabic",
  text: "arabic",
  urdu_translation: "urdu_translation",
  translation: "urdu_translation",
  urdu: "urdu_translation",
};

const HADITH_COLUMN_ALIASES: Record<string, string> = {
  collection: "collection",
  book: "book",
  hadith_number: "hadith_number",
  number: "hadith_number",
  arabic: "arabic",
  text: "arabic",
  urdu_translation: "urdu_translation",
  translation: "urdu_translation",
  urdu: "urdu_translation",
  reference: "reference",
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, "_");
}

function mapHeaders(headers: string[], aliases: Record<string, string>): Record<string, number> {
  const map: Record<string, number> = {};
  headers.forEach((h, i) => {
    const norm = normalizeHeader(h);
    const target = aliases[norm] ?? aliases[h];
    if (target) map[target] = i;
  });
  return map;
}

async function ingestQuran(rows: string[][], outputPath: string): Promise<void> {
  if (rows.length < 2) {
    console.error("CSV must have header row and at least one data row.");
    process.exit(1);
  }
  const headers = rows[0];
  const colMap = mapHeaders(headers, QURAN_COLUMN_ALIASES);

  if (!("arabic" in colMap) || !("urdu_translation" in colMap)) {
    console.error(
      "Quran CSV must have columns for arabic and urdu_translation (or text/translation)."
    );
    console.error("Headers found:", headers.join(", "));
    process.exit(1);
  }

  const ayahs: RawQuranAyah[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const surah = colMap.surah != null ? parseInt(row[colMap.surah], 10) : 1;
    const ayah = colMap.ayah != null ? parseInt(row[colMap.ayah], 10) : i;
    const arabic = (row[colMap.arabic] ?? "").trim();
    const urdu = (row[colMap.urdu_translation] ?? "").trim();
    if (!arabic || !urdu) continue;
    if (isNaN(surah) || isNaN(ayah)) continue;
    ayahs.push({ surah, ayah, arabic, urdu_translation: urdu });
  }

  if (ayahs.length === 0) {
    console.error("No valid ayahs found. Check column mapping.");
    process.exit(1);
  }

  await mkdir(join(outputPath, ".."), { recursive: true });
  const { writeFile } = await import("node:fs/promises");
  await writeFile(outputPath, JSON.stringify(ayahs, null, 2), "utf-8");
  console.log(`[OK] Saved ${ayahs.length} ayahs to ${outputPath}`);
}

async function ingestHadith(rows: string[][], outputPath: string): Promise<void> {
  if (rows.length < 2) {
    console.error("CSV must have header row and at least one data row.");
    process.exit(1);
  }
  const headers = rows[0];
  const colMap = mapHeaders(headers, HADITH_COLUMN_ALIASES);

  if (!("arabic" in colMap) || !("urdu_translation" in colMap) || !("collection" in colMap)) {
    console.error(
      "Hadith CSV must have columns: collection, arabic, urdu_translation (and optionally book, hadith_number, reference)."
    );
    console.error("Headers found:", headers.join(", "));
    process.exit(1);
  }

  const hadiths: RawHadith[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const collection = (row[colMap.collection] ?? "unknown").trim();
    const book = colMap.book != null ? parseInt(row[colMap.book], 10) : 0;
    const hadith_number = colMap.hadith_number != null ? parseInt(row[colMap.hadith_number], 10) : i;
    const arabic = (row[colMap.arabic] ?? "").trim();
    const urdu = (row[colMap.urdu_translation] ?? "").trim();
    const reference = colMap.reference != null ? (row[colMap.reference] ?? "").trim() : "";
    if (!arabic || !urdu || !collection) continue;
    hadiths.push({
      collection,
      book: isNaN(book) ? 0 : book,
      hadith_number: isNaN(hadith_number) ? i : hadith_number,
      arabic,
      urdu_translation: urdu,
      reference,
    });
  }

  if (hadiths.length === 0) {
    console.error("No valid hadiths found. Check column mapping.");
    process.exit(1);
  }

  await mkdir(join(outputPath, ".."), { recursive: true });
  const { writeFile } = await import("node:fs/promises");
  await writeFile(outputPath, JSON.stringify(hadiths, null, 2), "utf-8");
  console.log(`[OK] Saved ${hadiths.length} hadiths to ${outputPath}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const source = args.find((a) => !a.startsWith("--"));
  const typeArg = args.find((a) => a.startsWith("--type="));
  const outputArg = args.find((a) => a.startsWith("--output="));

  const type: IngestType = typeArg?.split("=")[1] === "hadith" ? "hadith" : "quran";
  const outputPath = outputArg
    ? resolve(ROOT, outputArg.split("=")[1])
    : type === "hadith"
      ? DEFAULT_HADITH_OUTPUT
      : DEFAULT_QURAN_OUTPUT;

  if (!source) {
    console.error("Usage: npx tsx scripts/ingest/from-csv.ts <path> [--type=quran|hadith] [--output=<path>]");
    console.error("Example: npx tsx scripts/ingest/from-csv.ts ./quran.csv --type=quran");
    process.exit(1);
  }

  const resolvedSource = resolve(ROOT, source);
  console.log(`Reading CSV: ${resolvedSource}`);

  const content = await readFile(resolvedSource, "utf-8");
  const rows = parse(content, { relax_column_count: true }) as string[][];

  if (type === "hadith") {
    await ingestHadith(rows, outputPath);
  } else {
    await ingestQuran(rows, outputPath);
  }

  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
