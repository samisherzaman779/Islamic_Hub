/**
 * Play Quran ayah range sequentially for Namaz visual guide.
 * Uses EveryAyah dataset.
 */

import { getPlaybackUrls, type ReciterId } from "./quran-audio";

export interface NamazQuranPlayOptions {
  surah: number;
  ayahRange: [number, number];
  reciter?: ReciterId;
  /** Fired after the first segment successfully starts playing */
  onStart?: () => void;
  onEnd?: () => void;
}

export function playAyahRange(
  audio: HTMLAudioElement,
  options: NamazQuranPlayOptions
): () => void {
  const { surah, ayahRange: [start, end], reciter = "Alafasy_128kbps", onStart, onEnd } = options;

  const urls: string[] = [];
  for (let ayah = start; ayah <= end; ayah++) {
    urls.push(...getPlaybackUrls(surah, ayah, reciter));
  }

  let urlIndex = 0;
  let started = false;

  const playNext = () => {
    if (urlIndex >= urls.length) {
      onEnd?.();
      return;
    }
    audio.src = urls[urlIndex]!;
    audio.load();
    audio.onended = () => {
      urlIndex++;
      playNext();
    };
    audio
      .play()
      .then(() => {
        if (!started) {
          started = true;
          onStart?.();
        }
      })
      .catch(() => onEnd?.());
  };

  playNext();
  return () => {
    audio.pause();
    audio.src = "";
  };
}
