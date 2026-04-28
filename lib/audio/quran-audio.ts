/**
 * Quran recitation audio - EveryAyah dataset
 * https://everyayah.com/data/{reciter}/{surah}{ayah}.mp3
 * Format: 001001.mp3 (surah 3 digits, ayah 3 digits)
 *
 * Performance: Load one ayah at a time. Browser caches MP3 responses.
 * No full surah preloading.
 */

export const QURAN_RECITERS = [
  { id: "Alafasy_128kbps", name: "Mishary Rashid Alafasy" },
  { id: "Abdul_Basit_Mujawwad_128kbps", name: "Abdul Basit Mujawwad" },
  { id: "Abdurrahmaan_As-Sudais_192kbps", name: "Abdul Rahman Al-Sudais" },
  { id: "MaherAlMuaiqly128kbps", name: "Maher Al-Muaiqly" },
] as const;

export type ReciterId = (typeof QURAN_RECITERS)[number]["id"];

const EVERYAYAH_BASE = "https://everyayah.com/data";

/**
 * Get audio URL for a single ayah from EveryAyah
 * @param surah - Surah number (1-114)
 * @param ayah - Ayah number
 * @param reciter - Reciter ID (default: Alafasy_128kbps)
 */
export function getAyahAudioUrl(
  surah: number,
  ayah: number,
  reciter: ReciterId = "Alafasy_128kbps"
): string {
  const surahPadded = String(surah).padStart(3, "0");
  const ayahPadded = String(ayah).padStart(3, "0");
  return `${EVERYAYAH_BASE}/${reciter}/${surahPadded}${ayahPadded}.mp3`;
}

/**
 * For surahs 2-114 (except 9), ayah 1: play Bismillah (1:1) first, then the ayah.
 * Returns [bismillahUrl, ayahUrl] or just [ayahUrl].
 */
export function getPlaybackUrls(
  surah: number,
  ayah: number,
  reciter: ReciterId
): string[] {
  if (surah >= 2 && surah !== 9 && ayah === 1) {
    return [
      getAyahAudioUrl(1, 1, reciter),
      getAyahAudioUrl(surah, ayah, reciter),
    ];
  }
  return [getAyahAudioUrl(surah, ayah, reciter)];
}
