/**
 * Quran word-level timing for synchronized recitation highlighting.
 * Load timing data per ayah only when needed.
 */

export interface WordWithTiming {
  word: string;
  start: number;
  end: number;
}

/**
 * Split Arabic ayah text into words (space-separated).
 * Handles common Uthmani script formatting.
 */
export function parseArabicWords(arabic: string): string[] {
  const trimmed = arabic.trim();
  if (!trimmed) return [];
  return trimmed.split(/\s+/).filter(Boolean);
}

/**
 * Count "effective" length for Arabic word timing (characters + diacritics weight).
 * Longer words typically take longer to recite.
 */
function wordWeight(word: string): number {
  if (!word) return 1;
  let w = 0;
  for (const c of word) {
    const code = c.codePointAt(0) ?? 0;
    if (code >= 0x0600 && code <= 0x06FF) w += 1; // Arabic
    else if (code >= 0xFE70 && code <= 0xFEFF) w += 1; // Arabic presentation
    else if (code >= 0x064B && code <= 0x065F) w += 0.3; // Diacritics
    else w += 0.5;
  }
  return Math.max(1, w);
}

/**
 * Build word timings from Arabic text and audio duration.
 * Uses character-weighted distribution when no segment data is available.
 * Longer words get proportionally more time (matches recitation patterns).
 * Times are in seconds (for audio.currentTime).
 */
export function estimateWordTimings(
  arabic: string,
  durationSeconds: number
): WordWithTiming[] {
  const words = parseArabicWords(arabic);
  if (words.length === 0 || durationSeconds <= 0) return [];

  const weights = words.map((w) => wordWeight(w));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) {
    const step = durationSeconds / words.length;
    return words.map((word, i) => ({
      word,
      start: i * step,
      end: (i + 1) * step,
    }));
  }

  let elapsed = 0;
  const result: WordWithTiming[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    const share = weights[i]! / totalWeight;
    const isLast = i === words.length - 1;
    const start = elapsed;
    const end = isLast ? durationSeconds : elapsed + durationSeconds * share;
    elapsed = end;
    result.push({ word, start, end });
  }
  return result;
}

/** Look-ahead (seconds) - highlight word slightly before it starts to match voice (compensates for render/processing lag) */
const LOOK_AHEAD = 0.12;

/**
 * Find the word index where currentTime falls within [start, end].
 * Returns -1 if no word matches.
 * - Uses [start, end) for interior words to avoid double-highlight at boundaries.
 * - Last word uses [start, end] inclusive to catch end-of-ayah.
 * - Look-ahead: highlight word ~120ms before it starts so highlight matches voice.
 */
export function findWordAtTime(
  words: WordWithTiming[],
  currentTime: number
): number {
  if (!words.length) return -1;
  if (currentTime < 0) return -1;

  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const isLast = i === words.length - 1;
    const effectiveStart = w.start - LOOK_AHEAD;
    const inRange = isLast
      ? currentTime >= effectiveStart && currentTime <= w.end + 0.03
      : currentTime >= effectiveStart && currentTime < w.end;
    if (inRange) return i;
  }

  if (currentTime <= words[words.length - 1]!.end + 0.05) return words.length - 1;
  return -1;
}
