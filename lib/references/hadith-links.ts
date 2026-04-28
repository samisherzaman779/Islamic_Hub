/**
 * Deep links and labels for hadith references in cross-reference UIs.
 * Collection browse API filters by `num` (see app/api/hadith/collections/[id]/route.ts).
 */

export function slugifyHadithCollectionId(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, "-").replace(/[`']/g, "");
}

/** Prefer metadata; else parse trailing book:number (e.g. 37:4214 → 4214). */
export function resolveHadithNumber(
  reference: string,
  hadithNumber?: number | null
): number | null {
  if (hadithNumber != null && Number.isFinite(hadithNumber)) {
    return hadithNumber;
  }
  return extractHadithNumberFromReference(reference);
}

/** Match server-side filtering in `app/api/hadith/collections/[id]/route.ts`. */
export function extractHadithNumberFromReference(reference: string): number | null {
  const ref = reference.trim();
  const tail = ref.match(/:(\d+)\s*$/);
  if (tail) return parseInt(tail[1]!, 10);
  const any = ref.match(/(\d+)\s*$/);
  return any ? parseInt(any[1]!, 10) : null;
}

export function hadithCollectionDeepHref(
  collection: string | undefined,
  reference: string,
  hadithNumber?: number | null
): string {
  const slug = collection?.trim() ? slugifyHadithCollectionId(collection) : "";
  const num = resolveHadithNumber(reference, hadithNumber);
  if (!slug || num == null) return "/hadith";
  return `/hadith/collection/${encodeURIComponent(slug)}?num=${num}`;
}

/** Avoid "Sunan X Sunan X 37:1" when reference already contains the collection name. */
export function formatHadithReferenceLabel(
  collection: string | undefined,
  reference: string
): string {
  const ref = reference.trim();
  const coll = collection?.trim();
  if (!coll) return ref;
  const refLower = ref.toLowerCase();
  const collLower = coll.toLowerCase();
  if (refLower.includes(collLower)) return ref;
  return `${coll} · ${ref}`;
}

/** Display label for indexed hadith corpus (Sunni vs Jafari). */
export function formatHadithSectLabel(sect?: string | null): "Sunni" | "Jafari" {
  return sect === "jafri" ? "Jafari" : "Sunni";
}
