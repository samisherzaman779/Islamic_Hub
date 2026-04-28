/**
 * Filter surahs by name, number, or keyword
 * Handles: "5" (exact), "1-20" (range), "baqarah", "الفاتحة"
 */

import { matchesText, matchesNumber } from "./text-filter";

export interface SurahFilterInfo {
  number: number;
  arabic: string;
  transliteration: string;
  ayahCount?: number;
}

export function filterSurahs(
  surahs: SurahFilterInfo[],
  query: string
): SurahFilterInfo[] {
  const q = query.trim();
  if (!q) return surahs;

  const rangeMatch = q.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1]!, 10);
    const end = parseInt(rangeMatch[2]!, 10);
    return surahs.filter((s) => s.number >= start && s.number <= end);
  }

  const exactNum = parseInt(q, 10);
  if (!isNaN(exactNum)) {
    return surahs.filter((s) => s.number === exactNum);
  }

  const lower = q.toLowerCase();
  return surahs.filter(
    (s) =>
      matchesText(s.arabic, q) ||
      matchesText(s.transliteration, q) ||
      s.number.toString().includes(lower)
  );
}
