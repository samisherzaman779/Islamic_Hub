/**
 * Prophets (Anbiya) — Structured schema for Islamic Knowledge Graph
 */

export type HadithGrade = "sahih" | "hasan" | "weak" | null;

export interface ProphetSources {
  quran: boolean;
  hadith: HadithGrade;
  tafsir: string[];
}

export interface ProphetEvent {
  id: string;
  title: string;
  description?: string;
  type: "revelation" | "miracle" | "trial" | "migration" | "battle" | "calling" | "death" | "other";
  location?: string;
  relatedEntities?: string[];
  quranRef?: { surah: number; ayah: number };
}

export interface ProphetManual {
  id: string;
  summary: string;
  key_events: ProphetEvent[];
  miracles: string[];
  qawm?: string;
  locations?: string[];
  timeline?: { era?: string; approximate?: string };
  sources?: ProphetSources;
  ai_insights?: {
    summary?: string;
    key_insights?: string[];
    relationship_explanations?: string[];
  };
}

export interface QuranProphetIndex {
  [prophetId: string]: Array<{ surah: number; ayah: number }>;
}
