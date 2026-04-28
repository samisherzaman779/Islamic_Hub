import type { ScholarResponse, ChatCitation, ChatSource } from "@/types/chat";
import type { HadithChunkMetadata } from "@/types/schema";
import type { RetrievedChunk } from "@/lib/rag/retrieve";
import { formatChunkReferenceLine } from "@/lib/rag/chunk-source-fields";

function hadithKeyFromMeta(m: HadithChunkMetadata): string {
  return `${m.collection.toLowerCase()}|${m.book}|${m.hadith_number}`;
}

/**
 * If retrieval included hadith but the model JSON omitted them, add citations/sources
 * so the UI can show hadith reference chips. Does not remove model citations.
 */
export function injectHadithCitationsFromRetrieval(
  response: ScholarResponse,
  chunks: RetrievedChunk[],
  maxInject = 4
): ScholarResponse {
  const hadithChunks = chunks
    .filter((c) => c.payload.type === "hadith")
    .sort((a, b) => b.score - a.score);
  if (hadithChunks.length === 0) return response;

  const existing = response.citations ?? [];
  if (existing.some((c) => c.type === "hadith")) return response;

  const seen = new Set<string>();
  const added: ChatCitation[] = [];
  for (const c of hadithChunks) {
    if (added.length >= maxInject) break;
    const m = c.payload.metadata as HadithChunkMetadata;
    const k = hadithKeyFromMeta(m);
    if (seen.has(k)) continue;
    seen.add(k);
    const ref = formatChunkReferenceLine(c.payload);
    added.push({
      type: "hadith",
      ref,
      arabic: m.arabic?.trim() || undefined,
      urdu_translation: m.urdu_translation?.trim() || undefined,
      english_translation: m.english_translation?.trim() || undefined,
    });
  }
  if (added.length === 0) return response;

  const citations: ChatCitation[] = [...existing, ...added];
  const byKey = (s: ChatSource) => `${s.type}:${s.ref}`;
  const sourceSet = new Set((response.sources ?? []).map(byKey));
  const extraSources: ChatSource[] = [];
  for (const a of added) {
    const s: ChatSource = { type: "hadith", ref: a.ref };
    if (sourceSet.has(byKey(s))) continue;
    sourceSet.add(byKey(s));
    extraSources.push(s);
  }

  return {
    ...response,
    citations,
    sources: [...(response.sources ?? []), ...extraSources],
  };
}
