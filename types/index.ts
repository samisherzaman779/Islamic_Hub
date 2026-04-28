/**
 * Shared type definitions
 * Used across: data, rag, agents, api, ui
 */

export type {
  EmbeddingPayload,
  ChunkMetadata,
  QuranChunkMetadata,
  HadithChunkMetadata,
  IbadatChunkMetadata,
  KnowledgeChunkMetadata,
  HistoryChunkMetadata,
  HistoryEra,
  ChunkId,
  RawQuranAyah,
  RawHadith,
  RawIbadat,
  RawHistoryEntry,
  HistoryChunkId,
  IbadatTopic,
  HadithSect,
  HadithGrade,
} from "./schema";
export { EMBEDDING_VERSION } from "./schema";

// Quran chunk/ayah structure (Phase 4)
export interface QuranChunk {
  type: "quran";
  surah: number;
  ayah: number;
  arabic: string;
  urdu_translation: string;
  tafseer?: string;
}

// Hadith chunk structure (Phase 4)
export interface HadithChunk {
  type: "hadith";
  collection: string;
  book: number;
  hadith_number: number;
  arabic: string;
  urdu_translation: string;
  reference: string;
  sect?: "sunni" | "jafri";
  grade?: "Sahih" | "Hasan" | "Daif" | "Unknown";
}

// Union for RAG retrieval
export type ContentChunk = QuranChunk | HadithChunk;

// RAG filter options
export interface RetrievalFilters {
  quranOnly?: boolean;
  hadithOnly?: boolean;
  urduOnly?: boolean;
  /** When set, only hadith chunks matching this sect (ignored for Quran). */
  hadithSect?: "sunni" | "jafri";
}

// Citation for API response (Phase 6 — legacy)
export interface Citation {
  type: "quran";
  surah: number;
  ayah: number;
}

export interface HadithCitation {
  type: "hadith";
  collection: string;
  number: number;
}

export type CitationItem = Citation | HadithCitation;

// Chat API response format (Phase 6)
export interface ChatResponse {
  answer: string;
  citations: CitationItem[];
}

export type { ScholarResponse, ChatCitation } from "./chat";
