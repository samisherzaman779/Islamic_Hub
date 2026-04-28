/**
 * Normalized reference lines for scholar context and logging.
 * Maps discriminated chunk metadata → flat fields (source_type = payload.type).
 */

import type { EmbeddingPayload } from "@/types/schema";
import type {
  HadithChunkMetadata,
  IbadatChunkMetadata,
  KnowledgeChunkMetadata,
  QuranChunkMetadata,
  HistoryChunkMetadata,
} from "@/types/schema";

export interface FlatChunkSourceFields {
  source_type: "quran" | "hadith" | "ibadat" | "knowledge" | "history";
  collection: string;
  book: number | null;
  hadith_number: number | null;
  surah: number | null;
  ayah: number | null;
  sect: string | null;
  topic: string | null;
  keywords: string[] | null;
  grade: string | null;
  reference: string;
}

export function flattenChunkSourceFields(p: EmbeddingPayload): FlatChunkSourceFields {
  switch (p.type) {
    case "knowledge": {
      const m = p.metadata as KnowledgeChunkMetadata;
      return {
        source_type: "knowledge",
        collection: m.category,
        book: null,
        hadith_number: null,
        surah: null,
        ayah: null,
        sect: null,
        topic: m.title,
        keywords: m.keywords ?? m.topics ?? null,
        grade: null,
        reference: `${m.category} — ${m.title} (${m.entityId})`,
      };
    }
    case "quran": {
      const m = p.metadata as QuranChunkMetadata;
      return {
        source_type: "quran",
        collection: "quran",
        book: null,
        hadith_number: null,
        surah: m.surah,
        ayah: m.ayah,
        sect: null,
        topic: m.topics?.[0] ?? null,
        keywords: m.topics ?? null,
        grade: null,
        reference: `Surah ${m.surah}:${m.ayah}`,
      };
    }
    case "hadith": {
      const m = p.metadata as HadithChunkMetadata;
      return {
        source_type: "hadith",
        collection: m.collection,
        book: m.book,
        hadith_number: m.hadith_number,
        surah: null,
        ayah: null,
        sect: m.sect ?? "sunni",
        topic: m.topic ?? m.topics?.[0] ?? null,
        keywords: m.keywords ?? m.topics ?? null,
        grade: m.grade ?? "Unknown",
        reference: m.reference || `${m.collection} ${m.book} ${m.hadith_number}`,
      };
    }
    case "ibadat": {
      const m = p.metadata as IbadatChunkMetadata;
      return {
        source_type: "ibadat",
        collection: "ibadat",
        book: null,
        hadith_number: null,
        surah: null,
        ayah: null,
        sect: null,
        topic: m.topic,
        keywords: m.keywords ?? m.topics ?? null,
        grade: null,
        reference: m.title ? `${m.topic} — ${m.title}` : m.topic,
      };
    }
    case "history": {
      const m = p.metadata as HistoryChunkMetadata;
      return {
        source_type: "history",
        collection: m.collection,
        book: null,
        hadith_number: null,
        surah: null,
        ayah: null,
        sect: null,
        topic: m.name,
        keywords: m.keywords ?? null,
        grade: null,
        reference: `${m.name} (${m.era})${m.sectionTitle ? ` — ${m.sectionTitle}` : ""}`,
      };
    }
    default: {
      const t = (p as { type: string }).type;
      throw new Error(`Unexpected EmbeddingPayload.type: ${String(t)}`);
    }
  }
}

export function formatChunkReferenceLine(p: EmbeddingPayload): string {
  const f = flattenChunkSourceFields(p);
  if (f.source_type === "quran") {
    return `Quran ${f.surah}:${f.ayah}`;
  }
  if (f.source_type === "hadith") {
    return `${f.collection} · Book ${f.book} · Hadith ${f.hadith_number} (${f.reference})`;
  }
  if (f.source_type === "knowledge") {
    return `Site knowledge [${f.collection}] — ${f.reference}`;
  }
  if (f.source_type === "history") {
    return `History [${f.collection}] — ${f.reference}`;
  }
  return `Ibadat · ${f.reference}`;
}
