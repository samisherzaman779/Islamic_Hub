/**
 * Research-grade keyword extraction for hadith metadata and embeddings.
 * Latin tokens + topic phrases; Arabic word-boundary extraction is limited (dictionary-free).
 */

/** Normalize whitespace and collapse repeated spaces. */
export function normalizeLabel(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/**
 * Extract lowercase Latin keywords (3+ chars) for cross-language search hints.
 */
export function extractLatinKeywords(text: string, max = 35): string[] {
  if (!text?.trim()) return [];
  const words = text.toLowerCase().match(/[a-z][a-z0-9]{2,}/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    if (seen.has(w)) continue;
    seen.add(w);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Merge user keywords, topic phrases, and auto-extracted tokens into a deduped list.
 */
export function mergeKeywordList(
  explicit: string[] | undefined,
  topicField: string | undefined,
  bodyText: string,
  topicTags: string[]
): string[] {
  const seen = new Set<string>();
  const add = (s: string) => {
    const k = s.trim().toLowerCase();
    if (k.length >= 2 && k.length <= 64) seen.add(k);
  };
  for (const x of explicit ?? []) add(x);
  if (topicField) {
    for (const part of topicField.split(/[,;|]/)) add(part);
  }
  for (const t of topicTags) add(t);
  for (const w of extractLatinKeywords(bodyText)) add(w);
  return [...seen].slice(0, 48);
}
