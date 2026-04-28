/** localStorage key for Quran ayah bookmarks (do not change lightly — existing users rely on it). */
export const BOOKMARK_STORAGE_KEY = "quran-bookmarks-v1";

const BOOKMARKS_CHANGED = "quran-bookmarks-changed";

export function makeBookmarkId(surah: number, ayah: number): string {
  return `${surah}::${ayah}`;
}

export function parseBookmarkId(id: string): { surah: number; ayah: number } | null {
  const sep = id.indexOf("::");
  if (sep < 0) return null;
  const surah = parseInt(id.slice(0, sep), 10);
  const ayah = parseInt(id.slice(sep + 2), 10);
  if (!Number.isFinite(surah) || !Number.isFinite(ayah)) return null;
  return { surah, ayah };
}

export function getBookmarkIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

export function isBookmarked(surah: number, ayah: number): boolean {
  const id = makeBookmarkId(surah, ayah);
  return new Set(getBookmarkIds()).has(id);
}

/** Toggles bookmark; returns whether the ayah is bookmarked after the operation. */
export function toggleBookmark(surah: number, ayah: number): boolean {
  const id = makeBookmarkId(surah, ayah);
  const s = new Set(getBookmarkIds());
  if (s.has(id)) s.delete(id);
  else s.add(id);
  localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify([...s]));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BOOKMARKS_CHANGED));
  }
  return s.has(id);
}

/** Cross-tab (`storage`) and same-tab (`quran-bookmarks-changed`) updates. */
export function subscribeQuranBookmarks(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === BOOKMARK_STORAGE_KEY || e.key === null) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(BOOKMARKS_CHANGED, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(BOOKMARKS_CHANGED, onCustom);
  };
}
