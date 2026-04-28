import type { RetrievedChunk } from "./retrieve";
import type { RetrievalFilters } from "@/types";
import type { ChatIntent } from "@/lib/chat/intent";

function countHadith(chunks: RetrievedChunk[]): number {
  return chunks.filter((c) => c.payload.type === "hadith").length;
}

/**
 * The LLM relevance filter sometimes keeps only Qur'an chunks and drops all hadith. If retrieval
 * had on-topic hadith, merge the top-scored ones back so the scholar can cite them.
 */
export function mergeStrippedHadith(
  preFilter: RetrievedChunk[],
  postFilter: RetrievedChunk[],
  minHadith: number,
  maxTotal: number
): RetrievedChunk[] {
  if (minHadith <= 0 || preFilter.length === 0) return postFilter;
  let h = countHadith(postFilter);
  if (h >= minHadith) return postFilter;
  const hadithByScore = preFilter
    .filter((c) => c.payload.type === "hadith")
    .sort((a, b) => b.score - a.score);
  if (hadithByScore.length === 0) return postFilter;
  const seen = new Set(postFilter.map((c) => c.payload.id));
  const out = [...postFilter];
  for (const c of hadithByScore) {
    if (out.length >= maxTotal) break;
    if (h >= minHadith) break;
    if (seen.has(c.payload.id)) continue;
    out.push(c);
    seen.add(c.payload.id);
    h++;
  }
  return out.sort((a, b) => b.score - a.score);
}

export function minHadithToPreserve(
  intent: ChatIntent
): { merge: number; augment: number } {
  if (intent === "quran") return { merge: 0, augment: 0 };
  if (intent === "ibadat") return { merge: 3, augment: 4 };
  if (intent === "hadith") return { merge: 2, augment: 5 };
  return { merge: 2, augment: 2 };
}

export function shouldSkipHadithTopUp(
  intent: ChatIntent,
  filters?: RetrievalFilters
): boolean {
  if (filters?.quranOnly) return true;
  return intent === "quran";
}
