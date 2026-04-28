/**
 * Chat API response types (Phase 6)
 */

export interface ChatCitation {
  type: "quran" | "hadith" | "ibadat" | "knowledge" | "history";
  ref: string;
  arabic?: string;
  urdu_translation?: string;
  english_translation?: string;
  /** @deprecated Use arabic + urdu_translation */
  ayahs?: number[];
  /** @deprecated Use arabic + urdu_translation */
  text?: string;
}

/** Compact references for UI (from model or derived from citations) */
export interface ChatSource {
  type: "quran" | "hadith" | "ibadat" | "knowledge" | "history";
  ref: string;
}

export interface ScholarResponse {
  answer: string;
  /** Short evidence summary grounded in retrieved snippets (may mirror answer) */
  evidence?: string;
  citations: ChatCitation[];
  /** Short refs for chips / footer; optional when citations carry full detail */
  sources?: ChatSource[];
  /** 0–1 aggregate confidence from retrieval + sources */
  confidenceScore?: number;
  /** Alias for lowConfidence — API clarity */
  lowConfidenceFlag?: boolean;
  /** When retrieval relevance is soft / broad */
  lowConfidence?: boolean;
  warning?: string;
  /** Alias for warning — API clarity */
  warningMessage?: string;
}
