import type { EmbeddingPayload } from "@/types/schema";
import type { HadithChunkMetadata } from "@/types/schema";
import {
  extractHadithNumberFromReference,
  slugifyHadithCollectionId,
} from "@/lib/references/hadith-links";

/** Trailing `book:hadith_number` (e.g. `Jami at-Tirmidhi 1:1` → book 1, hadith 1). */
export function parseHadithBookAndNumber(ref: string): { book: number; num: number } | null {
  const m = ref.trim().match(/(\d+):(\d+)\s*$/);
  if (!m) return null;
  return { book: parseInt(m[1]!, 10), num: parseInt(m[2]!, 10) };
}

function sameHadithKey(
  m: Pick<HadithChunkMetadata, "collection" | "book" | "hadith_number">
): string {
  return `${slugifyHadithCollectionId(m.collection)}:${m.book}:${m.hadith_number}`;
}

/**
 * Locate the processed chunk for a hadith so we can use full text for semantic "related" search.
 */
export function findHadithChunkByRef(
  chunks: EmbeddingPayload[],
  collectionName: string | undefined,
  hadithRef: string
): EmbeddingPayload | null {
  const ref = hadithRef.trim();
  if (!ref) return null;

  const hadithChunks = chunks.filter((c) => c.type === "hadith") as Array<
    EmbeddingPayload & { metadata: HadithChunkMetadata }
  >;

  const collSlug = collectionName?.trim() ? slugifyHadithCollectionId(collectionName) : null;
  const scoped = collSlug
    ? hadithChunks.filter((c) => slugifyHadithCollectionId(c.metadata.collection) === collSlug)
    : hadithChunks;

  const exact = scoped.find((c) => c.metadata.reference.trim() === ref);
  if (exact) return exact;

  if (collectionName?.trim()) {
    const combined = `${collectionName.trim()} ${ref}`.replace(/\s+/g, " ").trim();
    const byCombined = scoped.find((c) => c.metadata.reference.trim() === combined);
    if (byCombined) return byCombined;
  }

  const bn = parseHadithBookAndNumber(ref);
  if (bn && collSlug) {
    const byBook = scoped.find(
      (c) => c.metadata.book === bn.book && c.metadata.hadith_number === bn.num
    );
    if (byBook) return byBook;
  }

  const tailNum = extractHadithNumberFromReference(ref);
  if (tailNum != null && collSlug) {
    const byNum = scoped.find((c) => c.metadata.hadith_number === tailNum);
    if (byNum) return byNum;
  }

  if (!collSlug) {
    const across = hadithChunks.find((c) => c.metadata.reference.trim() === ref);
    return across ?? null;
  }

  return null;
}

export function hadithChunkKeyFromMetadata(m: HadithChunkMetadata): string {
  return sameHadithKey(m);
}

export function hadithResultKey(r: {
  collection?: string;
  book?: number;
  hadith_number?: number;
}): string | null {
  if (!r.collection?.trim() || r.book == null || r.hadith_number == null) return null;
  return sameHadithKey({
    collection: r.collection,
    book: r.book,
    hadith_number: r.hadith_number,
  });
}
