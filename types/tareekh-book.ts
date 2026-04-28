/**
 * Tareekh-ul-Khulafa structured chapter JSON — ingest / preprocess / validation (`data/history/tareekh-ul-khulafa/`).
 * Primary UI for readers is the original PDF on `/history`.
 */

export type TareekhBookSectionType =
  | "summary"
  | "heading"
  | "subheading"
  | "paragraph"
  | "quote"
  | "hadith_ref"
  | "note";

/** Canonical era tag for filters / RAG */
export type TareekhEraTag =
  | "book-intro"
  | "rashidun"
  | "fitna"
  | "umayyad"
  | "abbasid"
  | "survey"
  | "general";

export interface TareekhBookBilingual {
  urdu: string;
  english: string;
}

/** Optional machine-readable refs for `hadith_ref` / cross-refs */
export type TareekhBookSectionRef =
  | { kind: "hadith"; collection: string; hadithNumber: number }
  | { kind: "quran"; surah: number; ayah: number };

export interface TareekhBookSection {
  id: string;
  type: TareekhBookSectionType;
  urdu: string;
  english: string;
  ref?: TareekhBookSectionRef;
}

export interface TareekhTimelineEntry {
  /** Display label e.g. "632 CE" / "٦٣٢ ہجریٴٕتقریب" */
  year: string;
  urdu: string;
  english: string;
}

/**
 * Chapter root metadata (enrichment). All optional for backward compatibility.
 * Prefer `summary` here for the reader summary card; ingest may also emit `summary` sections.
 */
export interface TareekhBookChapter {
  id: string;
  title: TareekhBookBilingual;
  /** Short abstract shown above the article */
  summary?: TareekhBookBilingual;
  /** Search / RAG keywords */
  keywords?: string[];
  /** Era tag (defaults derived in preprocess if omitted) */
  era?: TareekhEraTag | string;
  /** Figure or dynasty label for this chapter */
  caliphName?: TareekhBookBilingual;
  /** Few dated milestones */
  timeline?: TareekhTimelineEntry[];
  sections: TareekhBookSection[];
}

/** Row in index.json (lightweight for chapter list) */
export interface TareekhBookIndexEntry {
  id: string;
  order: number;
  title: TareekhBookBilingual;
}

export interface TareekhBookIndex {
  bookId: string;
  title: TareekhBookBilingual;
  /** Optional edition note for ingest pipeline */
  editionNote?: string;
  chapters: TareekhBookIndexEntry[];
}

export function tareekhSectionText(lang: "urdu" | "english", s: TareekhBookSection): string {
  return lang === "urdu" ? s.urdu : s.english;
}
