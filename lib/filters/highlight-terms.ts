/**
 * Terms for in-text highlighting from a free-text search query (Explore, etc.).
 */
export function highlightTermsFromSearchQuery(q: string): string[] | undefined {
  const t = q.trim();
  if (!t) return undefined;
  const terms = t
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  return terms.length ? terms : undefined;
}

/**
 * Terms for translation highlighting on the collection page.
 * Mirrors `buildCollectionQueryParams`: only when the request uses `q` (keyword),
 * not number, range, or bare numeric filter.
 */
export function highlightTermsFromCollectionFilter(
  filterQuery: string
): string[] | undefined {
  const q = filterQuery.trim();
  if (!q) return undefined;
  const rangeMatch = q.match(/^(\d+)\s*-\s*(\d+)$/);
  if (rangeMatch) return undefined;
  const exactNum = parseInt(q, 10);
  if (!isNaN(exactNum)) return undefined;
  return highlightTermsFromSearchQuery(q);
}
