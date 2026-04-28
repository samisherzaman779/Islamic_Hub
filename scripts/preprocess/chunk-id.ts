/**
 * Chunk ID system — 1 ayah = 1 chunk for Quran
 * Format: quran:{surah}:{ayah} | hadith:{collection}:{book}:{number}:{hash}
 */

import { createHash } from "node:crypto";
import type { ChunkId, QuranChunkId, HadithChunkId, IbadatChunkId } from "../../types/schema";

const HASH_LENGTH = 8;

function contentHash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, HASH_LENGTH);
}

/** Quran: quran:{surah}:{ayah} — 1 ayah = 1 chunk */
export function createQuranChunkId(surah: number, ayah: number): QuranChunkId {
  return `quran:${surah}:${ayah}` as QuranChunkId;
}

export function createHadithChunkId(
  collection: string,
  book: number,
  hadithNumber: number,
  contentForHash: string
): HadithChunkId {
  const safeCollection = collection.replace(/[^a-zA-Z0-9_-]/g, "_");
  const hash = contentHash(contentForHash);
  return `hadith:${safeCollection}:${book}:${hadithNumber}:${hash}` as HadithChunkId;
}

const SLUG_MAX = 40;

function slugPart(s: string): string {
  const x = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX);
  return x || "entry";
}

export function createIbadatChunkId(
  topic: string,
  titleOrKey: string,
  contentForHash: string
): IbadatChunkId {
  const safeTopic = slugPart(topic);
  const safeKey = slugPart(titleOrKey);
  const hash = contentHash(contentForHash);
  return `ibadat:${safeTopic}:${safeKey}:${hash}` as IbadatChunkId;
}

export function parseChunkId(
  id: ChunkId
): { type: "quran" | "hadith" | "ibadat"; parts: Record<string, string | number> } {
  if (id.startsWith("quran:")) {
    const parts = id.split(":");
    const surah = Number(parts[1]);
    const ayah = Number(parts[2]);
    return { type: "quran", parts: { surah, ayah } };
  }
  if (id.startsWith("hadith:")) {
    const parts = id.split(":");
    const collection = parts[1] ?? "";
    const book = Number(parts[2]);
    const hadith_number = Number(parts[3]);
    const hash = parts[4] ?? "";
    return { type: "hadith", parts: { collection, book, hadith_number, hash } };
  }
  if (id.startsWith("ibadat:")) {
    const parts = id.split(":");
    const topic = parts[1] ?? "";
    const slug = parts[2] ?? "";
    const hash = parts[3] ?? "";
    return { type: "ibadat", parts: { topic, slug, hash } };
  }
  throw new Error(`Invalid chunk ID: ${id}`);
}

export function isQuranChunkId(id: ChunkId): id is QuranChunkId {
  return id.startsWith("quran:");
}

export function isHadithChunkId(id: ChunkId): id is HadithChunkId {
  return id.startsWith("hadith:");
}

export function isIbadatChunkId(id: ChunkId): id is IbadatChunkId {
  return id.startsWith("ibadat:");
}
