/**
 * Global playback actions for the bottom NowPlayingBar.
 * Page-level providers (Surah/Full Quran) register their handlers when active.
 */

export interface PlaybackActions {
  pause: () => void;
  resume: () => void;
  prev: () => void;
  next: () => void;
  canPrev: boolean;
  canNext: boolean;
  currentIndex: number;
  totalAyahs: number;
  currentPage?: number;
  isFullQuranMode?: boolean;
}

type Listener = (actions: PlaybackActions | null) => void;
const listeners = new Set<Listener>();
let actions: PlaybackActions | null = null;

function notify() {
  listeners.forEach((fn) => fn(actions));
}

export function registerPlaybackActions(a: PlaybackActions) {
  actions = a;
  notify();
}

export function unregisterPlaybackActions() {
  actions = null;
  notify();
}

export function getPlaybackActions(): PlaybackActions | null {
  return actions;
}

export function subscribePlaybackActions(listener: Listener): () => void {
  listeners.add(listener);
  listener(actions);
  return () => listeners.delete(listener);
}
