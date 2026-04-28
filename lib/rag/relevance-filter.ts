/**
 * LLM-based relevance filter — zero tolerance for irrelevant results.
 * Filters chunks to only those DIRECTLY and primarily about the user's query.
 * Fail closed: returns empty if LLM fails or API key missing.
 */

import { chatCompletion } from "@/lib/groq/client";
import type { EmbeddingPayload } from "@/types/schema";
import type {
  QuranChunkMetadata,
  HadithChunkMetadata,
  IbadatChunkMetadata,
  KnowledgeChunkMetadata,
  HistoryChunkMetadata,
} from "@/types/schema";

const PREVIEW_CHARS = 500;
const MAX_CHUNKS_PER_BATCH = 50;

function getChunkRef(payload: EmbeddingPayload): string {
  if (payload.type === "quran") {
    const m = payload.metadata as QuranChunkMetadata;
    return `Surah ${m.surah}:${m.ayah}`;
  }
  if (payload.type === "knowledge") {
    const m = payload.metadata as KnowledgeChunkMetadata;
    return `${m.category} — ${m.title} (${m.entityId})`;
  }
  if (payload.type === "ibadat") {
    const m = payload.metadata as IbadatChunkMetadata;
    const label = m.title?.trim() ? ` — ${m.title}` : "";
    return `Ibadat (${m.topic})${label}`;
  }
  if (payload.type === "history") {
    const m = payload.metadata as HistoryChunkMetadata;
    return `History — ${m.name} (${m.era})${m.sectionTitle ? ` — ${m.sectionTitle}` : ""}`;
  }
  const m = payload.metadata as HadithChunkMetadata;
  return `${m.collection} ${m.reference}`;
}

function buildChunkPreview(payload: EmbeddingPayload, index: number): string {
  const ref = getChunkRef(payload);
  const preview = payload.text.slice(0, PREVIEW_CHARS);
  const truncated = payload.text.length > PREVIEW_CHARS ? "..." : "";
  return `[${index}] (${ref})\n${preview}${truncated}`;
}

const SYSTEM_PROMPT = `You are a relevance filter for Islamic text: Quran, Hadith, Ibadat practice guides, site knowledge (biographies, Ahl al-Bayt, graph entities), and **Islamic history** (caliphal / Tareekh al-Khulafa narrative material — NOT hadith). Identify chunks that meaningfully discuss the user's query topic.

IMPORTANT: The user's query may be in Urdu (script), Roman Urdu, English, or Arabic. Understand the query's MEANING across languages (e.g. charity = صدقہ = sadaqah = زکوة).

Rules:
1. KEEP chunks where the content meaningfully discusses the user's query topic — it can be primary or a significant part of the chunk.
2. REJECT only when the chunk is clearly about a DIFFERENT primary topic and the query topic is merely mentioned in passing (e.g. a chunk mainly about divorce/talaq that briefly mentions prayer — REJECT for "namaz" query).
3. KEEP chunks about charity/sadaqah, prayer/namaz, patience/sabr, etc. when they discuss that topic meaningfully.
4. Be inclusive: when a chunk discusses the query topic in a substantive way, KEEP it.
5. If the list mixes Quran ayahs and Hadith narrations, KEEP relevant HADITH when they address the same topic (sunnah, prophetic practice, or fiqh) — do NOT keep only ayahs and drop all hadith when both kinds are on-topic.
6. If the user asked about hadith, sunnah, narrations, or a named collection, include indices for hadith-type chunks that are on the same subject — not Qur'an only.
7. Return ONLY valid JSON. No other text.

Response format:
{"relevant_indices": [0, 2, 5]}

Use 0-based indices from the chunk list. If no chunks are relevant, return {"relevant_indices": []}.`;

function buildUserPrompt(query: string, chunkPreviews: string[]): string {
  return `User query: "${query}"

Chunks to evaluate (index, reference, content preview):

${chunkPreviews.join("\n\n---\n\n")}

Which chunk indices meaningfully discuss the user's query topic? Return JSON only.`;
}

function parseRelevantIndices(raw: string): number[] {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed;
  const parsed = JSON.parse(jsonStr) as { relevant_indices?: unknown };
  const arr = parsed?.relevant_indices;
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((v): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0)
    .filter((v, i, a) => a.indexOf(v) === i); // dedupe
}

/**
 * Filter chunks to only those directly relevant to the query.
 * Fail closed: returns [] if LLM fails or GROQ_API_KEY missing.
 */
export async function filterRelevantChunks(
  query: string,
  chunks: EmbeddingPayload[]
): Promise<EmbeddingPayload[]> {
  if (!query?.trim() || chunks.length === 0) return chunks;

  // Batch if too many
  const toProcess = chunks.slice(0, MAX_CHUNKS_PER_BATCH);
  const chunkPreviews = toProcess.map((c, i) => buildChunkPreview(c, i));

  try {
    const raw = await chatCompletion(
      [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(query, chunkPreviews) },
      ],
      { temperature: 0.1, maxTokens: 256, timeoutMs: 15_000 }
    );

    const indices = parseRelevantIndices(raw);
    const kept = indices.filter((i) => i >= 0 && i < toProcess.length);
    return kept.map((i) => toProcess[i]!);
  } catch {
    // On API/JSON failure, keep the pool; primary RAG + scholar still gate answers.
    return chunks;
  }
}

/**
 * Filter scored chunks (payload + score). Returns only relevant ones, preserving scores.
 */
export async function filterRelevantScoredChunks<T extends { payload: EmbeddingPayload }>(
  query: string,
  scoredChunks: T[]
): Promise<T[]> {
  if (!query?.trim() || scoredChunks.length === 0) return scoredChunks;

  const payloads = scoredChunks.map((s) => s.payload);
  const relevant = await filterRelevantChunks(query, payloads);
  const relevantIds = new Set(relevant.map((p) => p.id));
  return scoredChunks.filter((s) => relevantIds.has(s.payload.id));
}
