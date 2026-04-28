/**
 * Ahl-al-Bayt knowledge schema
 * Designed for AI Scholar integration and structured display
 */

export interface AhlAlBaytPerson {
  id: string;
  name: string;
  arabic: string;
  title?: string;
  kunya?: string;
  shortDescription: string;
  /** For grid display */
  imageUrl?: string;
  /** Category: prophet | fatimah | imam | prominent */
  category: "prophet" | "fatimah" | "imam" | "prominent";
  /** Imam number (1-12) for the Twelve Imams */
  imamNumber?: number;
  born?: string;
  martyrdom?: string;
  ageAtMartyrdom?: number;
  periodOfImamate?: string;
  buried?: string;
  parents?: { father: string; mother: string };
  spouse?: string;
  children?: string[];
  biography: string;
  teachings?: string[];
  quotes?: Array<{ text: string; source?: string }>;
  timeline?: Array<{ year: string; event: string }>;
  related_quran?: Array<{ surah: number; ayah: number; reference: string; excerpt?: string }>;
  /** Static hadith references (reference + text) */
  related_hadith?: Array<{ reference: string; text: string }>;
  /** Search queries to fetch hadith from our platform's API */
  hadith_search_queries?: Array<{ query: string; collection?: string }>;
  /**
   * OR-list: each hadith must mention at least one anchor (name/title) in EN/Ur/Ar text.
   * Applied by /api/search via `rel` — keeps results on-topic for this figure only.
   */
  hadith_relevance_anchors?: string[];
}
