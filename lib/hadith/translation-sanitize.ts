/**
 * Ingest and legacy data sometimes put Arabic in `urdu_translation` (e.g. `urdu || arabic` fallback).
 * Never treat that as a real translation.
 */
export function normalizeForHadithTextCompare(s: string): string {
  return s.replace(/[\s\u200c\u200d\u200e\u200f]+/g, " ").trim();
}

/** True if the Urdu field is the same string as the Arabic matn (ingest bug / placeholder). */
export function isUrduTextDuplicateOfArabic(
  urdu: string,
  arabic: string
): boolean {
  const u = normalizeForHadithTextCompare(urdu);
  const a = normalizeForHadithTextCompare(arabic);
  if (!u || !a) return false;
  return u === a;
}

/** Return empty if Urdu is only a copy of the Arabic hadith text. */
export function stripUrduIfDuplicateOfArabic(
  urdu: string,
  arabic: string
): string {
  return isUrduTextDuplicateOfArabic(urdu, arabic) ? "" : urdu.trim();
}

