/**
 * Single canonical form for matching URL collection ids to `HadithChunkMetadata.collection`.
 * Fixes apostrophe / transliteration drift (e.g. sunan-an-nasai vs Sunan an-Nasa'i).
 */
export function normalizeCollectionSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[''`´]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/**
 * True if the reference string or stored hadith number matches a user number filter.
 * Handles "Book:Num", "… :4096", and exact metadata `hadith_number`.
 */
export function hadithRefMatchesUserNumber(
  reference: string,
  metaHadithNumber: number | undefined,
  n: number
): boolean {
  if (n < 1) return false;
  if (metaHadithNumber != null && !Number.isNaN(metaHadithNumber) && metaHadithNumber === n) {
    return true;
  }
  const ref = reference.trim();
  const atEnd = ref.match(/:(\d+)\s*$/);
  if (atEnd && parseInt(atEnd[1]!, 10) === n) return true;
  if (/^\d+$/.test(ref) && parseInt(ref, 10) === n) return true;
  if (n >= 3) {
    const loose = new RegExp(`(?<!\\d)${n}(?!\\d)`);
    if (loose.test(ref)) return true;
  }
  return false;
}
