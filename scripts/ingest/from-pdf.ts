#!/usr/bin/env node
/**
 * Quran/Hadith Data Ingestion from PDF
 *
 * Extracts text from PDF and parses into RawQuranAyah or RawHadith format.
 * Layout-dependent: expects structured content (e.g. Arabic line, Urdu line per ayah).
 *
 * Usage: npx tsx scripts/ingest/from-pdf.ts <path> [--type=quran|hadith] [--output=<path>]
 */

import { readFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { RawQuranAyah, RawHadith } from "../../types/schema";

const ROOT = process.cwd();
const DEFAULT_QURAN_OUTPUT = join(ROOT, "data", "raw", "quran.json");
const DEFAULT_HADITH_OUTPUT = join(ROOT, "data", "raw", "hadith.json");

type IngestType = "quran" | "hadith";

/**
 * Parse extracted PDF text into ayahs.
 * Heuristic: look for ayah markers (٭ or verse numbers) and pair Arabic + Urdu lines.
 * This is layout-dependent; adjust regex for your PDF structure.
 */
function parseQuranText(text: string): RawQuranAyah[] {
  const ayahs: RawQuranAyah[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let currentSurah = 1;
  let currentAyah = 1;

  // Common ayah separator in Urdu Quran PDFs
  const ayahSep = /[٭۞]|\d+\s*[۔]|\(\d+\)/;
  const surahMatch = /سور[تہ]?\s*(\d+)|surah\s*(\d+)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const surahNum = line.match(surahMatch);
    if (surahNum) {
      currentSurah = parseInt(surahNum[1] ?? surahNum[2], 10) || currentSurah;
      currentAyah = 1;
      continue;
    }

    // Arabic text typically contains Arabic script
    const hasArabic = /[\u0600-\u06FF]/.test(line);
    const hasUrdu = /[\u0600-\u06FF]/.test(line); // Urdu uses same range; distinguish by context

    if (ayahSep.test(line)) {
      // Line with ayah marker - might be start of new ayah
      currentAyah++;
      continue;
    }

    if (hasArabic && line.length > 5) {
      // Assume this is an Arabic ayah; next non-empty line might be Urdu
      const nextLine = lines[i + 1];
      if (nextLine && nextLine.length > 3 && /[\u0600-\u06FF]/.test(nextLine)) {
        ayahs.push({
          surah: currentSurah,
          ayah: currentAyah,
          arabic: line,
          urdu_translation: nextLine,
        });
        currentAyah++;
        i++; // skip Urdu line
      } else {
        ayahs.push({
          surah: currentSurah,
          ayah: currentAyah,
          arabic: line,
          urdu_translation: "",
        });
        currentAyah++;
      }
    }
  }

  return ayahs;
}

/**
 * Parse extracted PDF text into hadiths.
 * Heuristic: look for hadith number markers and collection names.
 */
function parseHadithText(text: string): RawHadith[] {
  const hadiths: RawHadith[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let currentCollection = "unknown";
  let currentBook = 0;
  let currentNumber = 1;

  const hadithNumMatch = /حدیث\s*[:\s]*(\d+)|hadith\s*[:\s]*(\d+)/i;
  const collectionMatch = /(بخاری|مسلم|ترمذی|ابوداؤد|نسائی|ابن ماجہ|صحیح)/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const coll = line.match(collectionMatch);
    if (coll) {
      currentCollection = coll[1];
      continue;
    }

    const num = line.match(hadithNumMatch);
    if (num) {
      currentNumber = parseInt(num[1] ?? num[2], 10) || currentNumber;
      continue;
    }

    if (/[\u0600-\u06FF]/.test(line) && line.length > 10) {
      const nextLine = lines[i + 1];
      const urdu = nextLine && /[\u0600-\u06FF]/.test(nextLine) ? nextLine : "";
      hadiths.push({
        collection: currentCollection,
        book: currentBook,
        hadith_number: currentNumber,
        arabic: line,
        urdu_translation: urdu,
        reference: `${currentCollection} ${currentNumber}`,
      });
      currentNumber++;
      if (urdu) i++;
    }
  }

  return hadiths;
}

async function main(): Promise<void> {
  const pdfParse = await import("pdf-parse");
  const { writeFile } = await import("node:fs/promises");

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
    console.error("Usage: npx tsx scripts/ingest/from-pdf.ts <path|url> [--type=quran|hadith] [--output=<path>]");
    console.error("Example: npx tsx scripts/ingest/from-pdf.ts ./quran.pdf --type=quran");
    console.error("Example: npx tsx scripts/ingest/from-pdf.ts https://example.com/quran.pdf --type=quran");
    process.exit(1);
  }

  let buffer: Buffer;
  if (source.startsWith("http://") || source.startsWith("https://")) {
    console.log(`Fetching PDF from URL: ${source}`);
    const res = await fetch(source);
    if (!res.ok) {
      console.error(`Fetch failed: ${res.status} ${res.statusText}`);
      console.error("Tip: Some hosts (e.g. archive.org) block automated requests. Download PDF manually and use: --source=./quran.pdf");
      process.exit(1);
    }
    const arrBuf = await res.arrayBuffer();
    buffer = Buffer.from(arrBuf);
  } else {
    const resolvedSource = resolve(ROOT, source);
    console.log(`Reading PDF: ${resolvedSource}`);
    buffer = await readFile(resolvedSource);
  }
  const data = await pdfParse.default(buffer);
  const text = data.text;

  if (!text || text.trim().length < 10) {
    console.error("Could not extract meaningful text from PDF.");
    process.exit(1);
  }

  let output: unknown;
  if (type === "hadith") {
    const hadiths = parseHadithText(text);
    if (hadiths.length === 0) {
      console.error("No hadiths parsed. PDF layout may not match expected structure.");
      process.exit(1);
    }
    output = hadiths;
    console.log(`[OK] Parsed ${hadiths.length} hadiths`);
  } else {
    const ayahs = parseQuranText(text);
    if (ayahs.length === 0) {
      console.error("No ayahs parsed. PDF layout may not match expected structure.");
      process.exit(1);
    }
    output = ayahs;
    console.log(`[OK] Parsed ${ayahs.length} ayahs`);
  }

  await mkdir(join(outputPath, ".."), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2), "utf-8");
  console.log(`[OK] Saved to ${outputPath}`);
  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
