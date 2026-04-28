/**
 * Bismillah handling for Quran display and audio.
 * For surahs 2-114 (except 9), the first ayah in the data may include Bismillah
 * prepended. We split it for display (Bismillah on its own line) and audio
 * (play Bismillah first, then ayah).
 */

export interface SplitAyahResult {
  bismillah: string | null;
  ayahOnly: string;
}

/**
 * Match Bismillah at start.
 * Data uses Uthmani: بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ (ٱ = alef wasla U+0671)
 * Diacritics: َ (fatha) ّ (shadda) - order can vary in Unicode.
 */
const BISMILLAH_PATTERNS = [
  /^بِسْمِ\s+[اٱأ]لل[َ ّ]+هِ\s+[اٱأ]لر[َ ّ]+حْمَٰنِ\s+[اٱأ]لر[َ ّ]+حِيمِ\s*/,
  /^بِسْمِ\s+[اٱأ]للَّهِ\s+[اٱأ]لرَّحْمَٰنِ\s+[اٱأ]لرَّحِيمِ\s*/,
  /^بِسْمِ\s+[اٱأ]للَّهِ\s+[اٱأ]لرَّحْمَٰنِ\s+[اٱأ]لرَّحِيمِ\s*/,
];

/** Strip Bismillah from text if present at start. Ensures ayah block is clean. */
export function stripBismillahFromText(arabic: string): string {
  const trimmed = arabic.trim();
  if (!trimmed) return trimmed;
  if (!trimmed.startsWith("بِسْمِ")) return trimmed;
  for (const p of BISMILLAH_PATTERNS) {
    const stripped = trimmed.replace(p, "").trim();
    if (stripped !== trimmed) return stripped;
  }
  // Fallback: split after حِيمِ
  if (trimmed.includes("حِيمِ")) {
    const idx = trimmed.indexOf("حِيمِ") + "حِيمِ".length;
    const after = trimmed.slice(idx).trim();
    if (after) return after;
  }
  return trimmed;
}

/**
 * Split Bismillah from ayah text when present.
 * Applies to surahs 2-114 (except 9), ayah 1.
 * Handles Uthmani variants (ٱ vs ا).
 * Also strips Bismillah if present in any ayah (e.g. data inconsistency).
 */
export function splitBismillahFromAyah(
  surah: number,
  ayah: number,
  arabic: string
): SplitAyahResult {
  const trimmed = arabic.trim();
  if (!trimmed) return { bismillah: null, ayahOnly: trimmed };

  // Only for first ayah of surahs 2-114 (Surah 9 has no Bismillah)
  if (surah === 1 || surah === 9 || ayah !== 1) {
    return { bismillah: null, ayahOnly: trimmed };
  }

  // Match Bismillah at start - try multiple patterns for Unicode variants
  const patterns = [
    /^بِسْمِ\s+[اٱأ]لل[َ ّ]+هِ\s+[اٱأ]لر[َ ّ]+حْمَٰنِ\s+[اٱأ]لر[َ ّ]+حِيمِ\s+(.*)$/,
    /^بِسْمِ\s+[اٱأ]للَّهِ\s+[اٱأ]لرَّحْمَٰنِ\s+[اٱأ]لرَّحِيمِ\s+(.*)$/,
    /^بِسْمِ\s+[اٱأ]للَّهِ\s+[اٱأ]لرَّحْمَٰنِ\s+[اٱأ]لرَّحِيمِ\s+(.*)$/,
  ];
  for (const p of patterns) {
    const match = trimmed.match(p);
    if (match) {
      const bismillah = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
      const ayahOnly = match[1]!.trim();
      return { bismillah: ayahOnly ? bismillah : null, ayahOnly: ayahOnly || trimmed };
    }
  }

  // Fallback: find "حِيمِ" (end of Bismillah) and split after it
  if (trimmed.startsWith("بِسْمِ") && trimmed.includes("حِيمِ")) {
    const idx = trimmed.indexOf("حِيمِ");
    if (idx > 0) {
      const bismillahEnd = idx + "حِيمِ".length;
      const afterBismillah = trimmed.slice(bismillahEnd).trim();
      if (afterBismillah) {
        return {
          bismillah: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
          ayahOnly: afterBismillah,
        };
      }
    }
  }

  return { bismillah: null, ayahOnly: trimmed };
}

/** Surah 1 Ayah 1 is Bismillah - use for audio when we need to play Bismillah first */
export const BISMILLAH_AUDIO = { surah: 1, ayah: 1 };

/** Whether this ayah needs Bismillah played before it */
export function needsBismillahBefore(surah: number, ayah: number): boolean {
  return surah >= 2 && surah !== 9 && ayah === 1;
}
