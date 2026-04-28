/**
 * Global Quran audio controller.
 * Ensures only one ayah plays at a time across the app.
 */

export interface AudioState {
  currentSurah: number | null;
  currentAyah: number | null;
  isPlaying: boolean;
}

type Listener = (state: AudioState) => void;

let state: AudioState = {
  currentSurah: null,
  currentAyah: null,
  isPlaying: false,
};

const listeners = new Set<Listener>();

let stopCurrent: (() => void) | null = null;
let currentAudioElement: HTMLAudioElement | null = null;

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function getAudioState(): AudioState {
  return { ...state };
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export function setStopHandler(handler: (() => void) | null, audio?: HTMLAudioElement | null) {
  stopCurrent = handler;
  currentAudioElement = audio ?? null;
}

/** Explicitly register the active audio element - call when playback starts */
export function registerActiveAudio(audio: HTMLAudioElement) {
  currentAudioElement = audio;
}

/** Pause at current position - keeps audio loaded for resume */
export function pauseOnly() {
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
    } catch {
      // ignore
    }
    // Keep currentAudioElement and src - do NOT clear
  }
  state = { ...state, isPlaying: false };
  notify();
}

/** Resume from paused position */
export function resume() {
  if (currentAudioElement) {
    try {
      currentAudioElement.play().then(() => {
        state = { ...state, isPlaying: true };
        notify();
      }).catch(() => {
        // e.g. user gesture required
      });
    } catch {
      // ignore
    }
  }
}

export function stop() {
  // Full stop - clears audio (for page change, reciter change, etc.)
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.src = "";
    } catch {
      // ignore
    }
    currentAudioElement = null;
  }
  stopCurrent?.();
  stopCurrent = null;
  state = { currentSurah: null, currentAyah: null, isPlaying: false };
  notify();
}

export function setPlaying(surah: number, ayah: number, isPlaying: boolean) {
  state = { currentSurah: surah, currentAyah: ayah, isPlaying };
  notify();
}

/** Call before starting new playback - stops any current ayah */
export function stopPreviousIfDifferent(surah: number, ayah: number) {
  if (
    state.isPlaying &&
    (state.currentSurah !== surah || state.currentAyah !== ayah)
  ) {
    stop();
  }
}

export function isThisAyahActive(surah: number, ayah: number): boolean {
  return state.currentSurah === surah && state.currentAyah === ayah;
}

/** True when audio is paused (loaded but not playing) - used to avoid restart on resume */
export function isPaused(): boolean {
  return currentAudioElement != null && !state.isPlaying;
}
