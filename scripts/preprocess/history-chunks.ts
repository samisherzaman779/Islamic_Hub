/**
 * Tareekh al-Khulafa → EmbeddingPayload[] for data/processed/chunks.json
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getReaderPathForSourceSegment } from "../../lib/history/book-href";
import type { BookManifest } from "../../types/history-book";
import type {
  EmbeddingPayload,
  HistoryChunkId,
  HistoryChunkMetadata,
  RawHistoryEntry,
} from "../../types/schema";
import { EMBEDDING_VERSION } from "../../types/schema";
import { splitBodyForRag } from "../ingest/history/utils";

const ROOT = process.cwd();
const DEFAULT_PATH = join(ROOT, "data", "raw", "history", "tarikh-al-khulafa.json");
const MANIFEST_PATH = join(ROOT, "data", "raw", "history", "tareekh-book-manifest.json");
const COLLECTION = "tareekh-ul-khulafa";

function safeSlug(s: string, i: number, j: number): string {
  const base = s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${base || "sec"}-${i}-${j}`.replace(/-+/g, "-");
}

function makeId(caliphId: string, sectionSlug: string): HistoryChunkId {
  const a = String(caliphId).replace(/:/g, "-").slice(0, 64);
  const b = String(sectionSlug).replace(/:/g, "-").slice(0, 64);
  return `history:${COLLECTION}:${a}:${b}` as HistoryChunkId;
}

function buildEmbedText(
  name: string,
  era: string,
  collection: string,
  sectionTitle: string,
  ur: string,
  en: string | undefined,
  kws: string[]
): string {
  const parts = [
    `Islamic history — ${collection}`,
    `Figure: ${name} (${era})`,
    `Section: ${sectionTitle}`,
    kws.length ? `Tags: ${kws.join(", ")}` : "",
    "",
    "Urdu:",
    ur,
  ];
  if (en?.trim()) {
    parts.push("", "English:", en.trim());
  }
  return parts.filter((x, i) => x || i < 3).join("\n");
}

async function loadBookManifestJson(): Promise<BookManifest | null> {
  try {
    const raw = JSON.parse(await readFile(MANIFEST_PATH, "utf-8")) as BookManifest;
    if (raw?.nodes && Array.isArray(raw.nodes)) return raw;
  } catch {
    /* no manifest */
  }
  return null;
}

export async function buildHistoryChunks(
  path: string = DEFAULT_PATH
): Promise<EmbeddingPayload[]> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, "utf-8"));
  } catch {
    return [];
  }
  const arr = Array.isArray(raw) ? raw : (raw as { entries?: unknown }).entries;
  if (!Array.isArray(arr)) return [];

  const bookManifest = await loadBookManifestJson();

  const out: EmbeddingPayload[] = [];
  for (const row of arr as RawHistoryEntry[]) {
    if (!row?.id || !row.name || !row.era) continue;
    const caliphId = String(row.id).replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
    const allKw = new Set(
      [
        ...(row.keywords ?? []),
        row.name,
        String(row.era),
        "history",
        "khalifa",
        "caliph",
      ].map((s) => String(s).toLowerCase())
    );

    // Summary chunk (if summaries exist)
    const sumUr = (row.summary_urdu ?? "").trim();
    const sumEn = (row.summary_en ?? "").trim();
    if (sumUr.length + sumEn.length > 24) {
      const sid = makeId(caliphId, "summary");
      const text = buildEmbedText(
        row.name,
        String(row.era),
        COLLECTION,
        "Summary",
        sumUr || sumEn,
        sumEn || undefined,
        [...allKw].slice(0, 20)
      );
      const reader = bookManifest
        ? getReaderPathForSourceSegment(bookManifest, caliphId, "summary")
        : null;
      const meta: HistoryChunkMetadata = {
        type: "history",
        collection: COLLECTION,
        caliphId,
        name: row.name,
        era: row.era,
        keywords: [...allKw].slice(0, 32),
        sectionTitle: "Summary",
        href: reader?.href ?? `/history/${caliphId}`,
        bookNodeId: reader?.bookNodeId,
        sourcePage: reader?.sourcePage,
      };
      if (text.replace(/\s+/g, " ").trim().length > 20) {
        out.push({ id: sid, type: "history", embedding_version: EMBEDDING_VERSION, text, metadata: meta });
      }
    }

    const tl = row.timeline ?? [];
    if (tl.length > 0) {
      const tid = makeId(caliphId, "timeline");
      const tLines = tl.map((t) => `${t.year}: ${t.event}${t.urdu ? ` (${t.urdu})` : ""}`).join("\n");
      if (tLines.length > 12) {
        const text = buildEmbedText(
          row.name,
          String(row.era),
          COLLECTION,
          "Timeline",
          tLines,
          undefined,
          [...allKw].slice(0, 20)
        );
        const reader = bookManifest
          ? getReaderPathForSourceSegment(bookManifest, caliphId, "timeline")
          : null;
        const meta: HistoryChunkMetadata = {
          type: "history",
          collection: COLLECTION,
          caliphId,
          name: row.name,
          era: row.era,
          keywords: [...allKw].slice(0, 32),
          sectionTitle: "Timeline",
          href: reader?.href ?? `/history/${caliphId}`,
          bookNodeId: reader?.bookNodeId,
          sourcePage: reader?.sourcePage,
        };
        out.push({ id: tid, type: "history", embedding_version: EMBEDDING_VERSION, text, metadata: meta });
      }
    }

    const sections = row.sections ?? [];
    sections.forEach((sec, i) => {
      const title = (sec.title ?? "Section").trim() || "Section";
      const ur0 = (sec.urdu ?? "").trim();
      const en0 = (sec.english ?? "").trim();
      const baseKw = new Set([...allKw, ...((sec.keywords ?? []) as string[]), title.toLowerCase()]);

      const bodyBlob = [ur0, en0].filter(Boolean).join("\n\n");
      const parts = splitBodyForRag(bodyBlob, 300, 500);
      const pieces = parts.length ? parts : [ur0 || en0 || title];
      pieces.forEach((body, j) => {
        if (body.length < 12) return;
        const slug = safeSlug(title, i, j) + (pieces.length > 1 ? `-p${j + 1}` : "");
        const id = makeId(caliphId, slug);
        const text = buildEmbedText(
          row.name,
          String(row.era),
          COLLECTION,
          title,
          body,
          en0 || undefined,
          [...baseKw].slice(0, 24)
        );
        const reader = bookManifest
          ? getReaderPathForSourceSegment(bookManifest, caliphId, "section", i)
          : null;
        const meta: HistoryChunkMetadata = {
          type: "history",
          collection: COLLECTION,
          caliphId,
          name: row.name,
          era: row.era,
          keywords: [...baseKw].slice(0, 32),
          sectionTitle: title,
          href: reader?.href ?? `/history/${caliphId}`,
          bookNodeId: reader?.bookNodeId,
          sourcePage: reader?.sourcePage,
        };
        out.push({ id, type: "history", embedding_version: EMBEDDING_VERSION, text, metadata: meta });
      });
    });
  }
  return out;
}
