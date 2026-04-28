/** localStorage key for saved hadith bookmarks (do not change — existing users rely on it). */
export const BOOKMARK_STORAGE_KEY = "hadith-bookmarks-v1";

const BOOKMARKS_CHANGED = "hadith-bookmarks-changed";

export function makeBookmarkId(collectionId: string | undefined, reference: string): string {
  return `${collectionId ?? "global"}::${reference}`;
}

export function parseBookmarkId(id: string): { collectionId: string; reference: string } | null {
  const sep = id.indexOf("::");
  if (sep < 0) return null;
  const collectionId = id.slice(0, sep);
  const reference = id.slice(sep + 2);
  if (!reference.trim()) return null;
  return { collectionId, reference };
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

export function isBookmarked(collectionId: string | undefined, reference: string): boolean {
  const id = makeBookmarkId(collectionId, reference);
  return new Set(getBookmarkIds()).has(id);
}

/** Toggles bookmark; returns whether the hadith is bookmarked after the operation. */
export function toggleBookmark(collectionId: string | undefined, reference: string): boolean {
  const id = makeBookmarkId(collectionId, reference);
  const s = new Set(getBookmarkIds());
  if (s.has(id)) s.delete(id);
  else s.add(id);
  localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify([...s]));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BOOKMARKS_CHANGED));
  }
  return s.has(id);
}

/** Cross-tab (`storage`) and same-tab (`hadith-bookmarks-changed`) updates. */
export function subscribeBookmarks(callback: () => void): () => void {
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
