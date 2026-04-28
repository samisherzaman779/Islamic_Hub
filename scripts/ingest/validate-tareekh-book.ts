#!/usr/bin/env node
/**
 * Validates data/history/tareekh-ul-khulafa/index.json and every chapter JSON.
 * Exit 1 on failure (CI-friendly).
 */
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import type { TareekhBookChapter, TareekhBookIndex } from "../../types/tareekh-book";

const ROOT = process.cwd();
const BOOK_DIR = join(ROOT, "data", "history", "tareekh-ul-khulafa");
const INDEX_FILE = join(BOOK_DIR, "index.json");

function fail(msg: string): never {
  console.error(`[validate-tareekh] ${msg}`);
  process.exit(1);
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) fail(msg);
}

async function main() {
  const raw = await readFile(INDEX_FILE, "utf8");
  let index: TareekhBookIndex;
  try {
    index = JSON.parse(raw) as TareekhBookIndex;
  } catch {
    fail(`Malformed JSON: ${INDEX_FILE}`);
  }

  assert(index.bookId === "tareekh-ul-khulafa", "index.bookId must be tareekh-ul-khulafa");
  assert(Array.isArray(index.chapters) && index.chapters.length > 0, "index.chapters must be non-empty");

  const seenOrder = new Set<number>();
  for (const e of index.chapters) {
    assert(typeof e.id === "string" && e.id.length > 0, `chapter entry missing id`);
    assert(typeof e.order === "number", `chapter ${e.id}: order must be number`);
    assert(!seenOrder.has(e.order), `duplicate chapter order ${e.order}`);
    seenOrder.add(e.order);
    assert(e.title?.urdu?.trim() && e.title?.english?.trim(), `chapter ${e.id}: bilingual title required`);

    const path = join(BOOK_DIR, `${e.id}.json`);
    let chapterRaw: string;
    try {
      chapterRaw = await readFile(path, "utf8");
    } catch {
      fail(`Missing chapter file for index entry "${e.id}": ${path}`);
    }

    let ch: TareekhBookChapter;
    try {
      ch = JSON.parse(chapterRaw) as TareekhBookChapter;
    } catch {
      fail(`Malformed JSON: ${path}`);
    }

    assert(ch.id === e.id, `${basename(path)}: root id "${ch.id}" must match filename / index (${e.id})`);
    assert(ch.title?.urdu?.trim() && ch.title?.english?.trim(), `${ch.id}: bilingual title required`);

    const hasSummaryRoot = Boolean(ch.summary?.urdu?.trim() && ch.summary?.english?.trim());
    assert(
      ch.sections.length > 0 || hasSummaryRoot,
      `${ch.id}: must have sections or chapter.summary (both urdu + english)`
    );

    const ids = new Set<string>();
    for (const sec of ch.sections) {
      assert(typeof sec.id === "string" && sec.id.trim(), `${ch.id}: section missing id`);
      assert(!ids.has(sec.id), `${ch.id}: duplicate section id ${sec.id}`);
      ids.add(sec.id);
      assert(sec.type && typeof sec.type === "string", `${ch.id}: section ${sec.id} type`);
      assert(typeof sec.urdu === "string" && sec.urdu.trim(), `${ch.id}: section ${sec.id} urdu empty`);
      assert(typeof sec.english === "string" && sec.english.trim(), `${ch.id}: section ${sec.id} english empty`);
    }
  }

  console.log(`[validate-tareekh] OK — ${index.chapters.length} chapters`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
