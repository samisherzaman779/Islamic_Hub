/**
 * Quran word timing loader.
 * Loads timing data per ayah when needed. Falls back to estimated timing.
 */

import type { WordWithTiming } from "./quran-segments";
import { estimateWordTimings } from "./quran-segments";

export interface TimingWord {
  text: string;
  start: number;
  end: number;
}

export interface TimingData {
  words: TimingWord[];
}

const TIMING_BASE = "/api/quran/timing";

/** In-memory cache for timing data */
const timingCache = new Map<string, WordWithTiming[]>();

/**
 * Load word timing for Bismillah.
 * Uses bismillah.json when available.
 */
export async function loadBismillahTiming(
  durationSeconds: number
): Promise<WordWithTiming[]> {
  const cacheKey = "bismillah";
  const cached = timingCache.get(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(`${TIMING_BASE}/bismillah`);
    if (res.ok) {
      const data = (await res.json()) as TimingData;
      const words: WordWithTiming[] = data.words.map((w) => ({
        word: w.text,
        start: w.start,
        end: w.end,
      }));
      timingCache.set(cacheKey, words);
      return words;
    }
  } catch {
    // Fallback to estimated
  }

  const estimated = estimateWordTimings(
    "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    durationSeconds
  );
  return estimated;
}

/** Ayah timing files we have (only bismillah for now). Add more as files are added. */
const AVAILABLE_AYAH_TIMINGS = new Set<string>();

/**
 * Load word timing for an ayah.
 * Uses {surah}{ayah}.json when available (e.g. 002255.json).
 * Skips fetch when we know no file exists - avoids 404 noise in terminal.
 */
export async function loadAyahTiming(
  surah: number,
  ayah: number,
  arabic: string,
  durationSeconds: number
): Promise<WordWithTiming[]> {
  const surahPadded = String(surah).padStart(3, "0");
  const ayahPadded = String(ayah).padStart(3, "0");
  const cacheKey = `${surahPadded}${ayahPadded}`;

  const cached = timingCache.get(cacheKey);
  if (cached) return cached;

  if (AVAILABLE_AYAH_TIMINGS.has(cacheKey)) {
    try {
      const res = await fetch(`${TIMING_BASE}/${surahPadded}${ayahPadded}`);
      if (res.ok) {
        const data = (await res.json()) as TimingData;
        const words: WordWithTiming[] = data.words.map((w) => ({
          word: w.text,
          start: w.start,
          end: w.end,
        }));
        timingCache.set(cacheKey, words);
        return words;
      }
    } catch {
      // Fallback to estimated
    }
  }

  return estimateWordTimings(arabic, durationSeconds);
}

/** Clear timing cache (e.g. when reciter changes) */
export function clearTimingCache(): void {
  timingCache.clear();
}
