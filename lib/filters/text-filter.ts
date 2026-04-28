/**
 * Text and number filter helpers for client-side filtering
 */

export function matchesText(text: string, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  const t = (text ?? "").toLowerCase();
  return t.includes(q);
}

/**
 * Check if a number matches the input.
 * Supports: "5" (exact), "1-10" or "1- 10" (range)
 */
export function matchesNumber(value: number, input: string): boolean {
  const s = input.trim();
  if (!s) return true;

  const rangeMatch = s.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1]!, 10);
    const end = parseInt(rangeMatch[2]!, 10);
    return value >= start && value <= end;
  }

  const exact = parseInt(s, 10);
  if (!isNaN(exact)) return value === exact;
  return false;
}

/**
 * Extract primary ayah number from ayahNumber (number or human-readable reference).
 * Handles: 5, "5", "1-7", "Surah Al-Baqarah 255", "Surah Al-Fatiha 1-7".
 */
export function getAyahNumber(ayahNumber: number | string): number {
  if (typeof ayahNumber === "number") return ayahNumber;
  const s = String(ayahNumber).trim();
  const leading = s.match(/^\d+/);
  if (leading) return parseInt(leading[0]!, 10);
  const rangeEnd = s.match(/(\d+)\s*-\s*(\d+)\s*$/);
  if (rangeEnd) return parseInt(rangeEnd[1]!, 10);
  const trailing = s.match(/(\d+)\s*$/);
  if (trailing) return parseInt(trailing[1]!, 10);
  return 0;
}
