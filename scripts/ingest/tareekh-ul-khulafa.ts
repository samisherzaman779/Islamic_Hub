#!/usr/bin/env node
/**
 * Ingest raw Tareekh al-Khulafa text → structured chapter JSON files + optional index.json
 *
 * Usage:
 *   npm run ingest:tareekh              # --demo: sample → data/history/tareekh-ul-khulafa-ingest-demo (+ index.json)
 *   npx tsx scripts/ingest/tareekh-ul-khulafa.ts --input path/to/export.txt --out data/history/tareekh-ul-khulafa --write-index
 *
 * Offline Python OCR/conversion (script kept OUTSIDE repo): scripts/ingest/EXTERNAL_CONVERSION_WORKFLOW.txt
 *
 * Source format (v1):
 * Each chapter starts with a delimiter line:
 *   @@@@ CHAPTER:chapter-id
 * YAML-ish meta lines (key: value) until a line containing only "---":
 *   title_ur: ...
 *   title_en: ...
 *   keywords: comma, separated
 *   era: rashidun | umayyad | abbasid | book-intro | survey | general | fitna
 *   caliph_ur: (optional)
 *   caliph_en: (optional)
 *   summary_ur: (optional multi-line until blank line or ENDMETA — kept simple: single line here)
 *   summary_en:
 * ---
 * Body lines after "---":
 *   # Heading UR|||Heading EN        (||| bilingual split)
 *   ## Sub UR|||Sub EN
 *   Plain paragraph UR|||EN           (paragraph merges consecutive plain lines)
 *   > Quote UR|||Quote EN
 * Blank lines separate paragraphs.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import type { TareekhBookChapter, TareekhBookIndex, TareekhBookSection } from "../../types/tareekh-book";

const META_KEYS = new Set([
  "title_ur",
  "title_en",
  "keywords",
  "era",
  "caliph_ur",
  "caliph_en",
  "summary_ur",
  "summary_en",
]);

function cleanupOcr(s: string): string {
  return s
    .replace(/\u00a0/g, " ")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\t+/g, " ")
    .replace(/ {3,}/g, " ")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

function splitBi(line: string): { ur: string; en: string } {
  const i = line.indexOf("|||");
  if (i < 0) return { ur: line.trim(), en: line.trim() };
  return { ur: line.slice(0, i).trim(), en: line.slice(i + 3).trim() };
}

function slugSection(prefix: string, i: number, k: number): string {
  return `${prefix}-s${i}-${k}`.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 80);
}

function parseChapterBody(lines: string[], chapterId: string): TareekhBookSection[] {
  const sections: TareekhBookSection[] = [];
  let i = 0;
  let secIdx = 0;

  const pushParagraph = (partsUr: string[], partsEn: string[]) => {
    const ur = partsUr.join(" ").trim();
    const en = partsEn.join(" ").trim();
    if (!ur && !en) return;
    sections.push({
      id: slugSection(chapterId, secIdx++, 0),
      type: "paragraph",
      urdu: ur,
      english: en || ur,
    });
  };

  let bufUr: string[] = [];
  let bufEn: string[] = [];

  const flushPara = () => {
    if (bufUr.length || bufEn.length) {
      pushParagraph(bufUr, bufEn);
      bufUr = [];
      bufEn = [];
    }
  };

  while (i < lines.length) {
    const raw = lines[i]!;
    const line = raw.trimEnd();
    i++;

    if (line.trim() === "") {
      flushPara();
      continue;
    }

    const t = line.trim();

    if (t.startsWith(">")) {
      flushPara();
      const bi = splitBi(t.replace(/^>\s*/, ""));
      sections.push({
        id: slugSection(chapterId, secIdx++, 1),
        type: "quote",
        urdu: bi.ur,
        english: bi.en || bi.ur,
      });
      continue;
    }

    if (t.startsWith("##")) {
      flushPara();
      const bi = splitBi(t.replace(/^##+\s*/, ""));
      sections.push({
        id: slugSection(chapterId, secIdx++, 2),
        type: "subheading",
        urdu: bi.ur,
        english: bi.en || bi.ur,
      });
      continue;
    }

    if (t.startsWith("#")) {
      flushPara();
      const bi = splitBi(t.replace(/^#+\s*/, ""));
      sections.push({
        id: slugSection(chapterId, secIdx++, 3),
        type: "heading",
        urdu: bi.ur,
        english: bi.en || bi.ur,
      });
      continue;
    }

    const bi = splitBi(t);
    bufUr.push(bi.ur);
    bufEn.push(bi.en || bi.ur);
  }
  flushPara();
  return sections;
}

interface ParsedChapter {
  id: string;
  meta: Record<string, string>;
  bodyLines: string[];
}

function parseRawBook(raw: string): ParsedChapter[] {
  const text = cleanupOcr(raw);
  const lines = text.split("\n");
  const out: ParsedChapter[] = [];
  let currentId: string | null = null;
  let buf: string[] = [];

  const flush = () => {
    if (!currentId) return;
    const meta: Record<string, string> = {};
    let j = 0;
    while (j < buf.length) {
      const L = buf[j]!.trimEnd();
      j++;
      if (L.trim() === "---") break;
      const m = L.match(/^([a-z_]+):\s*(.*)$/i);
      if (!m) continue;
      const key = m[1]!.toLowerCase();
      const val = (m[2] ?? "").trim();
      if (!META_KEYS.has(key)) continue;
      meta[key] = val;
    }
    const bodyLines = buf.slice(j).map((l) => l.replace(/\s+$/, ""));
    out.push({ id: currentId, meta, bodyLines });
    buf = [];
  };

  for (const line of lines) {
    const md = line.match(/^@@@@\s*CHAPTER:\s*(\S+)\s*$/);
    if (md) {
      flush();
      currentId = md[1]!;
      continue;
    }
    if (currentId) buf.push(line);
  }
  flush();

  if (out.length === 0) {
    throw new Error('No chapters found. Start sections with: @@@@ CHAPTER:chapter-id');
  }
  return out;
}

function toChapter(pc: ParsedChapter): TareekhBookChapter {
  const id = pc.id;
  const titleUr = pc.meta["title_ur"] ?? "";
  const titleEn = pc.meta["title_en"] ?? "";
  const keywords =
    (pc.meta["keywords"] ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean) ?? [];

  const sections = parseChapterBody(pc.bodyLines, id);
  const ch: TareekhBookChapter = {
    id,
    title: { urdu: titleUr, english: titleEn },
    sections,
  };

  if (pc.meta["summary_ur"] || pc.meta["summary_en"]) {
    ch.summary = {
      urdu: pc.meta["summary_ur"] ?? "",
      english: pc.meta["summary_en"] ?? "",
    };
  }
  if (pc.meta["era"]) ch.era = pc.meta["era"];
  if (keywords.length) ch.keywords = keywords;
  if (pc.meta["caliph_ur"] || pc.meta["caliph_en"]) {
    ch.caliphName = {
      urdu: pc.meta["caliph_ur"] ?? "",
      english: pc.meta["caliph_en"] ?? "",
    };
  }
  return ch;
}

const SAMPLE_INGEST_REL = join("data", "raw", "history", "tareekh-ul-khulafa-sample.txt");
const DEMO_OUT_REL = join("data", "history", "tareekh-ul-khulafa-ingest-demo");
const PROD_BOOK_DIR = resolve(process.cwd(), "data", "history", "tareekh-ul-khulafa");

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  let input = "";
  let explicitInput = false;
  let outDir = join(process.cwd(), "data", "history", "tareekh-ul-khulafa");
  let writeIndex = false;
  let demo = false;
  let allowPartialIndex = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      console.log(`Tareekh ingest — structured chapters + optional index.json

  npm run ingest:tareekh
      Uses --demo (sample file → ${DEMO_OUT_REL})

  Options:
  --demo           Read ${SAMPLE_INGEST_REL}, write ${DEMO_OUT_REL}, --write-index
  --input <path>   Raw book text (see header comment for format)
  --out <dir>      Output directory (default: data/history/tareekh-ul-khulafa)
  --write-index           Emit index.json from parsed chapters
  --allow-partial-index   Allow overwriting production index with few chapters (e.g. sample only)
`);
      process.exit(0);
    } else if (a === "--demo") {
      demo = true;
    } else if (a === "--input" && argv[i + 1]) {
      input = argv[++i]!;
      explicitInput = true;
    } else if (a === "--out" && argv[i + 1]) {
      outDir = join(process.cwd(), argv[++i]!);
    } else if (a === "--write-index") {
      writeIndex = true;
    } else if (a === "--allow-partial-index") {
      allowPartialIndex = true;
    }
  }

  if (demo && !explicitInput) {
    input = SAMPLE_INGEST_REL;
    outDir = join(process.cwd(), DEMO_OUT_REL);
    writeIndex = true;
    console.info(`[tareekh-ingest] --demo → ${input} → ${outDir}\n`);
  }

  if (!input) {
    console.error(`Missing --input (or run --demo / npm run ingest:tareekh).

  tsx scripts/ingest/tareekh-ul-khulafa.ts --input <raw.txt> [--out dir] [--write-index]
  tsx scripts/ingest/tareekh-ul-khulafa.ts --demo`);
    process.exit(1);
  }

  const { readFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  const absInput = resolve(process.cwd(), input);
  let raw: string;
  try {
    raw = await readFile(absInput, "utf-8");
  } catch (e: unknown) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      console.error(`[tareekh-ingest] Input file not found:
  ${absInput}

This path must exist before ingest runs. The repo does not ship a full-book transcript — create the file (e.g. OCR export, then edit into ingest format).

Smoke test (same folder as this script):
  cmd /c copy data\\raw\\history\\tareekh-ul-khulafa-sample.txt data\\raw\\history\\tareekh-full.txt

Then replace tareekh-full.txt content with your real book text (@@@@ CHAPTER lines, etc.).

Other examples:
  --input data/raw/history/tareekh-ul-khulafa-sample.txt
  --input D:\\Books\\my-export.txt`);
      process.exit(1);
    }
    throw e;
  }
  const parsed = parseRawBook(raw);
  await mkdir(outDir, { recursive: true });

  const indexChapters: TareekhBookIndex["chapters"] = [];

  for (let order = 0; order < parsed.length; order++) {
    const pc = parsed[order]!;
    const ch = toChapter(pc);
    if (!ch.id || !ch.title.english || !ch.sections.length) {
      console.warn(`[skip] ${pc.id}: missing title or empty sections`);
      continue;
    }
    const path = join(outDir, `${ch.id}.json`);
    await writeFile(path, JSON.stringify(ch, null, 2), "utf-8");
    console.log(`[ok] ${path}`);
    indexChapters.push({
      id: ch.id,
      order,
      title: ch.title,
    });
  }

  if (writeIndex && indexChapters.length > 0) {
    const resolvedOut = resolve(outDir);
    const onlySample =
      indexChapters.length === 1 && indexChapters[0]!.id === "sample-chapter";
    if (
      resolvedOut === PROD_BOOK_DIR &&
      onlySample &&
      !allowPartialIndex
    ) {
      console.error(`[tareekh-ingest] Refusing to overwrite index.json in production folder with only "sample-chapter".

  Smoke test (safe):     npm run ingest:tareekh
  Full book:             put every chapter (@@@@ CHAPTER:muqadima, abu-bakr, …) in your --input file
  Override (risky):      add --allow-partial-index`);
      process.exit(1);
    }

    const index: TareekhBookIndex = {
      bookId: "tareekh-ul-khulafa",
      title: {
        urdu: "تاریخ الخلفاء",
        english: "Tareekh al-Khulafa",
      },
      editionNote: `Generated from ${basename(input)}`,
      chapters: indexChapters,
    };
    await writeFile(join(outDir, "index.json"), JSON.stringify(index, null, 2), "utf-8");
    console.log(`[ok] ${join(outDir, "index.json")}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
