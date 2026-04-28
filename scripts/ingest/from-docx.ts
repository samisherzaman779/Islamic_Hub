#!/usr/bin/env node
/**
 * Quran/Hadith Data Ingestion from DOCX
 *
 * Extracts text from DOCX and parses into RawQuranAyah or RawHadith format.
 * Layout-dependent: expects structured content similar to PDF.
 *
 * Usage: npx tsx scripts/ingest/from-docx.ts <path> [--type=quran|hadith] [--output=<path>]
 */

import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { RawQuranAyah, RawHadith } from "../../types/schema";

const ROOT = process.cwd();
const DEFAULT_QURAN_OUTPUT = join(ROOT, "data", "raw", "quran.json");
const DEFAULT_HADITH_OUTPUT = join(ROOT, "data", "raw", "hadith.json");

type IngestType = "quran" | "hadith";

/**
 * Parse extracted DOCX text into ayahs.
 * Same heuristic as PDF: ayah markers, Arabic + Urdu line pairs.
 */
function parseQuranText(text: string): RawQuranAyah[] {
  const ayahs: RawQuranAyah[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let currentSurah = 1;
  let currentAyah = 1;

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

    const hasArabic = /[\u0600-\u06FF]/.test(line);

    if (ayahSep.test(line)) {
      currentAyah++;
      continue;
    }

    if (hasArabic && line.length > 5) {
      const nextLine = lines[i + 1];
      if (nextLine && nextLine.length > 3 && /[\u0600-\u06FF]/.test(nextLine)) {
        ayahs.push({
          surah: currentSurah,
          ayah: currentAyah,
          arabic: line,
          urdu_translation: nextLine,
        });
        currentAyah++;
        i++;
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
 * Parse extracted DOCX text into hadiths.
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
  const mammoth = await import("mammoth");
  const { readFile, writeFile } = await import("node:fs/promises");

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
    console.error("Usage: npx tsx scripts/ingest/from-docx.ts <path> [--type=quran|hadith] [--output=<path>]");
    console.error("Example: npx tsx scripts/ingest/from-docx.ts ./quran.docx --type=quran");
    process.exit(1);
  }

  const resolvedSource = resolve(ROOT, source);
  console.log(`Reading DOCX: ${resolvedSource}`);

  const buffer = await readFile(resolvedSource);
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value;

  if (!text || text.trim().length < 10) {
    console.error("Could not extract meaningful text from DOCX.");
    process.exit(1);
  }

  let output: unknown;
  if (type === "hadith") {
    const hadiths = parseHadithText(text);
    if (hadiths.length === 0) {
      console.error("No hadiths parsed. DOCX layout may not match expected structure.");
      process.exit(1);
    }
    output = hadiths;
    console.log(`[OK] Parsed ${hadiths.length} hadiths`);
  } else {
    const ayahs = parseQuranText(text);
    if (ayahs.length === 0) {
      console.error("No ayahs parsed. DOCX layout may not match expected structure.");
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
