/**
 * Word-level pronunciation playback.
 * Tries /audio/words/{wordId}.mp3 first; falls back to seeking ayah audio.
 */

/**
 * Play word pronunciation.
 * @param wordId - e.g. "001001_1" (surah_ayah_wordIndex)
 * @param fallbackAyahUrl - If word audio not found, play ayah from startTime
 * @param startTime - Start time in seconds for fallback
 */
export async function playWordAudio(
  wordId: string,
  fallbackAyahUrl?: string,
  startTime?: number
): Promise<void> {
  const wordUrl = `/audio/words/${wordId}.mp3`;

  const audio = new Audio();

  const tryWordFile = () => {
    audio.src = wordUrl;
    audio.load();
    return audio.play().catch(() => {
      if (fallbackAyahUrl != null && startTime != null) {
        audio.src = fallbackAyahUrl;
        audio.currentTime = startTime;
        audio.load();
        return audio.play();
      }
      return Promise.reject(new Error("Word audio not available"));
    });
  };

  return tryWordFile();
}
