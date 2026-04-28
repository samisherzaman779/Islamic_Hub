#!/usr/bin/env node
/**
 * Phase 4 — Data Preprocessing Pipeline (STANDALONE)
 *
 * Runs outside Next.js runtime. Use: npx tsx scripts/preprocess/run.ts
 *
 * Input (hadith):
 *   - data/raw/hadith-sunni/*.json — merge all (e.g. bukhari.json, muslim.json)
 *   - data/raw/hadith-jafri/*.json — merge all
 *   - Legacy: data/raw/hadith.json (always merged if present)
 *   - Legacy: data/raw/hadith-jafri.json — merged only if hadith-jafri/ had no rows (avoids dup after split)
 *
 * Input (ibadat):
 *   - data/ibadat/*.json — worship / practice guides (topic namaz | dua | kalma)
 *
 * Output: data/processed/chunks.json (embedding-ready)
 */

import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { RawQuranAyah, RawHadith } from "../../types/schema";
import {
  validateQuranBatch,
  validateHadithBatch,
  validateIbadatBatch,
  normalizeRawHadithRecord,
  normalizeRawIbadatRecord,
} from "./validation";
import { chunkQuranAyahSafe, chunkHadithSafe, chunkIbadatSafe } from "./chunking";
import { buildKnowledgeChunks } from "./knowledge-chunks";
/** `data/history/tareekh-ul-khulafa/` — canonical book JSON (see also `./history-chunks` for legacy raw array). */
import { buildTareekhBookHistoryChunks } from "./tareekh-book-chunks";

const ROOT = process.cwd();
const RAW_DIR = join(ROOT, "data", "raw");
const RAW_QURAN = join(RAW_DIR, "quran.json");
const RAW_QURAN_ARABIC = join(RAW_DIR, "quran-arabic.json");
const RAW_QURAN_URDU = join(RAW_DIR, "quran-urdu.json");
const RAW_QURAN_ENGLISH = join(RAW_DIR, "quran-english.json");
const RAW_HADITH = join(RAW_DIR, "hadith.json");
const RAW_HADITH_JAFRI = join(RAW_DIR, "hadith-jafri.json");
const RAW_HADITH_SUNNI_DIR = join(RAW_DIR, "hadith-sunni");
const RAW_HADITH_JAFRI_DIR = join(RAW_DIR, "hadith-jafri");
const IBADAT_DIR = join(ROOT, "data", "ibadat");
const OUTPUT_DIR = join(ROOT, "data", "processed");
const OUTPUT_FILE = join(OUTPUT_DIR, "chunks.json");

async function loadJsonArray(path: string): Promise<Record<string, unknown>[]> {
  try {
    const raw = await readFile(path, "utf-8");
    const data = JSON.parse(raw);
    const arr = Array.isArray(data) ? data : data.ayahs ?? data.quran ?? [];
    return arr as Record<string, unknown>[];
  } catch {
    return [];
  }
}

/** Load every *.json in a directory (arrays of hadith objects). */
async function loadHadithJsonDir(
  dir: string,
  label: string
): Promise<{ rows: Record<string, unknown>[]; fileCount: number }> {
  const rows: Record<string, unknown>[] = [];
  let fileCount = 0;
  let names: string[] = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    names = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".json"))
      .map((e) => e.name)
      .sort();
  } catch {
    return { rows, fileCount: 0 };
  }
  for (const name of names) {
    const path = join(dir, name);
    try {
      const raw = await readFile(path, "utf-8");
      const data = JSON.parse(raw);
      const arr = Array.isArray(data) ? data : data.hadiths ?? data.hadith ?? [];
      const n = arr.length;
      rows.push(...(arr as Record<string, unknown>[]));
      fileCount += 1;
      if (n > 0) {
        console.log(`[hadith] ${label}/${name}: ${n} rows`);
      }
    } catch (e) {
      console.warn(`[WARN] Skip ${path}:`, (e as Error).message);
    }
  }
  return { rows, fileCount };
}

/** Load every *.json in data/ibadat/ (arrays of ibadat guide objects). */
async function loadIbadatJsonDir(
  dir: string
): Promise<{ rows: Record<string, unknown>[]; fileCount: number }> {
  const rows: Record<string, unknown>[] = [];
  let fileCount = 0;
  let names: string[] = [];
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    names = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".json"))
      .map((e) => e.name)
      .sort();
  } catch {
    return { rows, fileCount: 0 };
  }
  for (const name of names) {
    const path = join(dir, name);
    try {
      const raw = await readFile(path, "utf-8");
      const data = JSON.parse(raw);
      const arr = Array.isArray(data) ? data : data.ibadat ?? data.entries ?? [];
      const n = arr.length;
      rows.push(...(arr as Record<string, unknown>[]));
      fileCount += 1;
      if (n > 0) {
        console.log(`[ibadat] ${name}: ${n} rows`);
      }
    } catch (e) {
      console.warn(`[WARN] Skip ${path}:`, (e as Error).message);
    }
  }
  return { rows, fileCount };
}

async function loadRawQuran(): Promise<RawQuranAyah[]> {
  for (const path of [RAW_QURAN, join(RAW_DIR, "quran.sample.json")]) {
    try {
      const arr = await loadJsonArray(path);
      if (arr.length === 0) continue;
      let ayahs = arr.map((a) => ({
        surah: a.surah as number,
        ayah: a.ayah as number,
        arabic: String(a.arabic ?? "").trim(),
        urdu_translation: String(a.urdu_translation ?? "").trim(),
        english_translation: a.english_translation ? String(a.english_translation).trim() : undefined,
        tafseer: a.tafseer ? String(a.tafseer).trim() : undefined,
      })) as RawQuranAyah[];

      if (!ayahs.some((a) => a.english_translation)) {
        const engArr = await loadJsonArray(RAW_QURAN_ENGLISH);
        if (engArr.length > 0) {
          const engMap = new Map<string, string>();
          for (const e of engArr) {
            const key = `${e.surah}:${e.ayah}`;
            engMap.set(key, String(e.english_translation ?? e.text ?? "").trim());
          }
          ayahs = ayahs.map((a) => ({
            ...a,
            english_translation: engMap.get(`${a.surah}:${a.ayah}`) || undefined,
          }));
        }
      }
      return ayahs;
    } catch {
      continue;
    }
  }

  const [arabicArr, urduArr, englishArr] = await Promise.all([
    loadJsonArray(RAW_QURAN_ARABIC),
    loadJsonArray(RAW_QURAN_URDU),
    loadJsonArray(RAW_QURAN_ENGLISH),
  ]);

  if (arabicArr.length > 0 && urduArr.length > 0) {
    const urduMap = new Map<string, string>();
    for (const u of urduArr) {
      urduMap.set(`${u.surah}:${u.ayah}`, String(u.urdu_translation ?? u.text ?? "").trim());
    }
    const engMap = new Map<string, string>();
    for (const e of englishArr) {
      engMap.set(`${e.surah}:${e.ayah}`, String(e.english_translation ?? e.text ?? "").trim());
    }
    return arabicArr.map((a) => ({
      surah: a.surah as number,
      ayah: a.ayah as number,
      arabic: String(a.arabic ?? a.text ?? "").trim(),
      urdu_translation: urduMap.get(`${a.surah}:${a.ayah}`) ?? "",
      english_translation: engMap.get(`${a.surah}:${a.ayah}`) || undefined,
      tafseer: undefined,
    })) as RawQuranAyah[];
  }

  console.warn(`[WARN] No raw Quran found, using empty.`);
  return [];
}

async function loadRawHadith(): Promise<RawHadith[]> {
  const merged: Record<string, unknown>[] = [];

  const sunni = await loadHadithJsonDir(RAW_HADITH_SUNNI_DIR, "hadith-sunni");
  const jafriDir = await loadHadithJsonDir(RAW_HADITH_JAFRI_DIR, "hadith-jafri");
  if (jafriDir.fileCount > 0 && jafriDir.rows.length === 0) {
    console.warn(
      "[hadith] hadith-jafri/*.json files exist but every array is empty ([]). Add hadith objects, then run preprocess again."
    );
  }
  // Rows in this folder are always Twelver (Jafari) for collection grouping / RAG.
  merged.push(
    ...sunni.rows,
    ...jafriDir.rows.map((r) => ({ ...r, sect: "jafri" as const }))
  );

  if (sunni.fileCount === 0 && jafriDir.fileCount === 0) {
    console.log(
      "[hadith] No files under hadith-sunni/ or hadith-jafri/ — use those folders or legacy hadith.json"
    );
  }

  try {
    const raw = await readFile(RAW_HADITH, "utf-8");
    const data = JSON.parse(raw);
    const arr = Array.isArray(data) ? data : data.hadiths ?? data.hadith ?? [];
    merged.push(...(arr as Record<string, unknown>[]));
    console.log(`[hadith] ${arr.length} rows from hadith.json (legacy)`);
  } catch {
    console.warn(`[WARN] No raw Hadith at ${RAW_HADITH}`);
  }

  if (jafriDir.rows.length === 0) {
    try {
      const rawJ = await readFile(RAW_HADITH_JAFRI, "utf-8");
      const dataJ = JSON.parse(rawJ);
      const arrJ = Array.isArray(dataJ) ? dataJ : dataJ.hadiths ?? dataJ.hadith ?? [];
      merged.push(...(arrJ as Record<string, unknown>[]));
      console.log(`[hadith] ${arrJ.length} rows from hadith-jafri.json (legacy)`);
    } catch {
      /* optional */
    }
  } else {
    console.log(
      "[hadith] Skipped root hadith-jafri.json (using data/raw/hadith-jafri/*.json only)"
    );
  }

  if (merged.length === 0) {
    console.warn(`[WARN] No raw Hadith data.`);
    return [];
  }

  const normalized = merged.map((h) => normalizeRawHadithRecord(h));
  return dedupeHadiths(normalized);
}

async function loadRawIbadatRows(): Promise<Record<string, unknown>[]> {
  const { rows, fileCount } = await loadIbadatJsonDir(IBADAT_DIR);
  if (fileCount === 0) {
    console.log("[ibadat] No files under data/ibadat/ — optional");
  }
  return rows;
}

/** Keep first occurrence per (collection, book, hadith_number). */
function dedupeHadiths(hadiths: RawHadith[]): RawHadith[] {
  const seen = new Set<string>();
  const out: RawHadith[] = [];
  let skipped = 0;
  for (const h of hadiths) {
    const key = `${h.collection}\0${h.book}\0${h.hadith_number}`;
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    out.push(h);
  }
  if (skipped > 0) {
    console.log(`[hadith] Removed ${skipped} duplicate row(s) (same collection + book + hadith_number)`);
  }
  return out;
}

async function main(): Promise<void> {
  console.log("Phase 4 — Preprocessing pipeline\n");

  const quranAyahs = await loadRawQuran();
  const hadiths = await loadRawHadith();
  const ibadatRaw = await loadRawIbadatRows();
  const knowledgeChunks = await buildKnowledgeChunks();
  const historyChunks = await buildTareekhBookHistoryChunks();

  if (
    quranAyahs.length === 0 &&
    hadiths.length === 0 &&
    ibadatRaw.length === 0 &&
    knowledgeChunks.length === 0 &&
    historyChunks.length === 0
  ) {
    console.log("No raw data found. Creating sample output structure.");
    await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(
      OUTPUT_FILE,
      JSON.stringify({ chunks: [], meta: { quranCount: 0, hadithCount: 0 } }, null, 2),
      "utf-8"
    );
    console.log(`Written: ${OUTPUT_FILE}`);
    return;
  }

  const quranValidation = validateQuranBatch(quranAyahs);
  if (!quranValidation.valid) {
    console.error("[ERROR] Quran validation failed:");
    quranValidation.errors.slice(0, 10).forEach((e) => console.error("  -", e));
    if (quranValidation.errors.length > 10) {
      console.error(`  ... and ${quranValidation.errors.length - 10} more`);
    }
    process.exit(1);
  }

  const hadithValidation = validateHadithBatch(hadiths);
  if (!hadithValidation.valid) {
    console.error("[ERROR] Hadith validation failed:");
    hadithValidation.errors.slice(0, 10).forEach((e) => console.error("  -", e));
    if (hadithValidation.errors.length > 10) {
      console.error(`  ... and ${hadithValidation.errors.length - 10} more`);
    }
    process.exit(1);
  }

  const ibadatValidation = validateIbadatBatch(ibadatRaw);
  if (!ibadatValidation.valid) {
    console.error("[ERROR] Ibadat validation failed:");
    ibadatValidation.errors.slice(0, 10).forEach((e) => console.error("  -", e));
    if (ibadatValidation.errors.length > 10) {
      console.error(`  ... and ${ibadatValidation.errors.length - 10} more`);
    }
    process.exit(1);
  }

  const ibadatRows = ibadatRaw.map((r) => normalizeRawIbadatRecord(r));

  const quranChunks = chunkQuranAyahSafe(quranAyahs);
  const hadithChunks = chunkHadithSafe(hadiths);
  const ibadatChunks = chunkIbadatSafe(ibadatRows);
  const allChunks = [
    ...quranChunks,
    ...hadithChunks,
    ...ibadatChunks,
    ...knowledgeChunks,
    ...historyChunks,
  ];

  await mkdir(OUTPUT_DIR, { recursive: true });
  const output = {
    chunks: allChunks,
    meta: {
      quranChunks: quranChunks.length,
      hadithChunks: hadithChunks.length,
      ibadatChunks: ibadatChunks.length,
      knowledgeChunks: knowledgeChunks.length,
      historyChunks: historyChunks.length,
      total: allChunks.length,
      generatedAt: new Date().toISOString(),
    },
  };

  await writeFile(OUTPUT_FILE, JSON.stringify(output, null, 2), "utf-8");

  if (process.env.LOG_RAG === "1") {
    console.log(
      JSON.stringify({
        stage: "preprocess.done",
        quranChunks: quranChunks.length,
        hadithChunks: hadithChunks.length,
        ibadatChunks: ibadatChunks.length,
        knowledgeChunks: knowledgeChunks.length,
        historyChunks: historyChunks.length,
        total: allChunks.length,
        output: OUTPUT_FILE,
        ts: new Date().toISOString(),
      })
    );
  }

  console.log(`[OK] Processed ${quranAyahs.length} ayahs → ${quranChunks.length} chunks`);
  console.log(`[OK] Processed ${hadiths.length} hadiths → ${hadithChunks.length} chunks`);
  console.log(`[OK] Processed ${ibadatRaw.length} ibadat rows → ${ibadatChunks.length} chunks`);
  console.log(`[OK] Site knowledge → ${knowledgeChunks.length} chunks`);
  console.log(`[OK] Islamic history (Tareekh al-Khulafa) → ${historyChunks.length} chunks`);
  console.log(`[OK] Total: ${allChunks.length} embedding-ready chunks`);
  console.log(`[OK] Written: ${OUTPUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
