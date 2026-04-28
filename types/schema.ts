/**
 * Phase 4 — Structured schemas for preprocessing pipeline
 * Raw input → Validated → Chunked → Embedding-ready
 */

// ─── Raw input (from PDF extraction or manual JSON) ─────────────────────────

export interface RawQuranAyah {
  surah: number;
  ayah: number;
  arabic: string;
  urdu_translation: string;
  english_translation?: string;
  tafseer?: string;
}

/** Sunni vs Twelver Shia (Jafri) corpora — keep collections and sect consistent. */
export type HadithSect = "sunni" | "jafri";

/** Authentication / reliability label (Sunni isnād grades or general). */
export type HadithGrade = "Sahih" | "Hasan" | "Daif" | "Unknown";

export interface RawHadith {
  collection: string;
  book: number;
  hadith_number: number;
  /** Optional display label (e.g. book/volume name) when book is numeric. */
  book_label?: string;
  /** Chapter / kitāb title for grouping and filters. */
  chapter?: string;
  /** Primary narrator (ṣaḥābī or next narrator in chain). */
  narrator?: string;
  /** Isnād chain as ordered segments (optional). */
  chain?: string[];
  /** Single topic label or comma-separated topics (normalized in preprocess). */
  topic?: string;
  /** Explicit keywords from source data; merged with auto-extracted keywords. */
  keywords?: string[];
  arabic: string;
  /** Internal pipeline field; populated from `urdu` or `urdu_translation`. */
  urdu_translation: string;
  english_translation?: string;
  /** Auto-built in preprocess when omitted: "Book n, Hadith m". */
  reference: string;
  /** Defaults to "sunni" in preprocessing if omitted (backward compatible). */
  sect?: HadithSect;
  /** Defaults to "Unknown" if omitted. */
  grade?: HadithGrade;
}

// ─── Chunk ID system (deterministic + hash-based) ─────────────────────────────

/** Quran: quran:{surah}:{ayah} (1 ayah = 1 chunk) */
export type QuranChunkId = `quran:${number}:${number}`;

/** Hadith: hadith:{collection}:{book}:{number}:{hash} */
export type HadithChunkId = `hadith:${string}:${number}:${number}:${string}`;

/** Ibadat guides: ibadat:{topic}:{slug}:{hash} */
export type IbadatChunkId = `ibadat:${string}:${string}:${string}`;

/**
 * Site knowledge: Sahaba, Ahl al-Bayt, manual prophets, genealogy summaries, knowledge-graph nodes.
 * Format: `knowledge:{category}:{entityId}` (entityId slug safe, no unescaped colons in segments).
 */
export type KnowledgeChunkId = `knowledge:${string}:${string}`;

/**
 * Islamic history (Tareekh al-Khulafa / caliphal compendia).
 * `history:{collectionId}:{caliphId}:{sectionSlug}`
 */
export type HistoryChunkId = `history:${string}:${string}:${string}`;

export type ChunkId = QuranChunkId | HadithChunkId | IbadatChunkId | KnowledgeChunkId | HistoryChunkId;

/** Embedding model version for cache invalidation */
export const EMBEDDING_VERSION = "v2";

// ─── Embedding-ready payload (output of preprocessing) ────────────────────────

export interface EmbeddingPayload {
  id: ChunkId;
  text: string;           // Concatenated text for embedding
  metadata: ChunkMetadata;
  type: "quran" | "hadith" | "ibadat" | "knowledge" | "history";
  embedding_version: string;
}

export interface QuranChunkMetadata {
  type: "quran";
  surah: number;
  ayah: number;           // Single ayah (1 ayah = 1 chunk)
  arabic: string;
  urdu_translation: string;
  english_translation?: string;
  tafseer?: string;
  topics?: string[];
}

export interface HadithChunkMetadata {
  type: "hadith";
  collection: string;
  book: number;
  hadith_number: number;
  book_label?: string;
  chapter?: string;
  narrator?: string;
  chain?: string[];
  /** Primary topic string from source (optional). */
  topic?: string;
  /** Merged explicit + extracted keywords for filters and UI. */
  keywords?: string[];
  arabic: string;
  urdu_translation: string;
  english_translation?: string;
  /** Some Jafari raw exports use `english` only; pipeline may map it to english_translation. */
  english?: string;
  reference: string;
  /** Omitted in older chunks — treat as sunni. */
  sect?: HadithSect;
  /** Omitted in older chunks — treat as Unknown. */
  grade?: HadithGrade;
  /** Topic tags (dictionary + text extraction). */
  topics?: string[];
}

/** Worship / practice guides (from internal `data/ibadat/*.json` only). */
export type IbadatTopic = "namaz" | "dua" | "kalma";

export interface RawIbadat {
  topic: IbadatTopic;
  keywords?: string[];
  /** Short label for UI / citations */
  title?: string;
  arabic?: string;
  urdu?: string;
  english?: string;
}

export interface IbadatChunkMetadata {
  type: "ibadat";
  topic: IbadatTopic;
  keywords?: string[];
  title?: string;
  arabic?: string;
  urdu?: string;
  english?: string;
  topics?: string[];
}

/** RAG: biographies, graph nodes, lineage summaries (not direct Quran/hadith matn). */
export type KnowledgeCategory =
  | "sahaba"
  | "ahl-al-bayt"
  | "prophet-manual"
  | "genealogy"
  | "knowledge_graph";

export interface KnowledgeChunkMetadata {
  type: "knowledge";
  category: KnowledgeCategory;
  /** Stable id within category (e.g. slug) */
  entityId: string;
  title: string;
  /** Optional app path for citations */
  href?: string;
  topics?: string[];
  keywords?: string[];
}

export type HistoryEra = "rashidun" | "umayyad" | "abbasid";

export interface HistoryChunkMetadata {
  type: "history";
  collection: string;
  /** Caliph / ruler id (URL slug) */
  caliphId: string;
  name: string;
  era: HistoryEra | string;
  keywords?: string[];
  /** Human-readable section title (from source) */
  sectionTitle?: string;
  /** Tareekh book: structured reader chapter id (often same as caliphId) */
  bookChapter?: string;
  /** Tareekh book: `heading` | `paragraph` | `quote` | … (from source JSON) */
  sectionType?: string;
  /** Citation path in app */
  href?: string;
  /** Book reader node id (when using Tareekh book manifest) */
  bookNodeId?: string;
  /** Optional page in a facsimile edition */
  sourcePage?: number;
}

export type ChunkMetadata = QuranChunkMetadata | HadithChunkMetadata | IbadatChunkMetadata | KnowledgeChunkMetadata | HistoryChunkMetadata;

// ─── Raw history (Tareekh al-Khulafa) — ingest / preprocess ─────────────────

export interface RawHistoryTimelineEntry {
  year: string;
  event: string;
  /** urdu (optional) */
  urdu?: string;
}

export interface RawHistorySection {
  title: string;
  urdu: string;
  english?: string;
  keywords?: string[];
}

export interface RawHistoryEntry {
  id: string;
  name: string;
  era: HistoryEra | string;
  summary_urdu?: string;
  summary_en?: string;
  sections: RawHistorySection[];
  timeline?: RawHistoryTimelineEntry[];
  keywords?: string[];
}

// ─── Validation boundaries ───────────────────────────────────────────────────

export const QURAN_SURAH_COUNT = 114;
export const QURAN_AYAH_RANGES: Record<number, number> = {
  // Surah number → ayah count (partial; full list in validation)
  1: 7, 2: 286, 3: 200, 4: 176, 5: 120, 6: 165, 7: 206, 8: 75, 9: 129,
  10: 109, 11: 123, 12: 111, 13: 43, 14: 52, 15: 99, 16: 128, 17: 111,
  18: 110, 19: 98, 20: 135, 21: 112, 22: 78, 23: 118, 24: 64, 25: 77,
  26: 227, 27: 93, 28: 88, 29: 69, 30: 60, 31: 34, 32: 30, 33: 73, 34: 54,
  35: 45, 36: 83, 37: 182, 38: 88, 39: 75, 40: 85, 41: 54, 42: 53, 43: 89,
  44: 59, 45: 37, 46: 35, 47: 38, 48: 29, 49: 18, 50: 45, 51: 60, 52: 49,
  53: 62, 54: 55, 55: 78, 56: 96, 57: 29, 58: 22, 59: 24, 60: 13, 61: 14,
  62: 11, 63: 11, 64: 18, 65: 12, 66: 12, 67: 30, 68: 52, 69: 52, 70: 44,
  71: 28, 72: 28, 73: 20, 74: 56, 75: 40, 76: 31, 77: 50, 78: 40, 79: 46,
  80: 42, 81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26,
  89: 30, 90: 20, 91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19, 97: 5,
  98: 8, 99: 8, 100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4,
  107: 7, 108: 3, 109: 6, 110: 3, 111: 5, 112: 4, 113: 5, 114: 6,
};
