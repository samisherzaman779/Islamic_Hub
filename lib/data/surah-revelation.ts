/**
 * Makki / Madani revelation type for Surahs
 * Based on standard Islamic scholarship
 */
export const MADANI_SURAHS = new Set([
  2, 3, 4, 5, 8, 9, 22, 24, 33, 47, 48, 49, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 98, 99, 110,
]);

export function getRevelationType(surahNumber: number): "makki" | "madani" {
  return MADANI_SURAHS.has(surahNumber) ? "madani" : "makki";
}
