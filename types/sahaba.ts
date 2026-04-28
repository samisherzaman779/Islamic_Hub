/**
 * Sahaba Karam knowledge schema
 * Designed for Islamic Knowledge Graph and AI search integration
 * References: Al-Isabah, Usud al-Ghabah, Siyar A'lam al-Nubala, Hayat al-Sahaba
 */

export interface SahabiRelations {
  father?: string;
  mother?: string;
  spouse?: string;
  wife?: string;
  wives?: string[];
  children?: string[];
  daughter?: string;
  son?: string;
  sons?: string[];
  companions?: string[];
  teacher?: string;
  successor?: string;
  father_in_law?: string;
}

export interface Sahabi {
  id: string;
  name: string;
  arabic: string;
  kunya?: string;
  birth_year?: number;
  death_year?: number;
  tribe?: string;
  role: string;
  category?: "khulafa" | "ashra-mubashra" | "narrator" | "muhajir" | "ansar" | "other";
  known_for: string[];
  battles?: string[];
  hadith_narrated?: number;
  biography: string;
  relations?: SahabiRelations;
}
