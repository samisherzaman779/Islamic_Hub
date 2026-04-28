/**
 * Hybrid semantic search v2: BGE embeddings + keyword + topic + reranking.
 * final_score = 0.6 * vector_score + 0.2 * keyword_score + 0.2 * topic_match_score
 * Flow: vectorSearch(100) → rerank(10) → hybrid scoring → top 10
 */

import { BgeEmbeddingService } from "@/lib/embeddings";
import { createVectorStore } from "@/lib/vector-store";
import { searchRawHadithKeyword } from "./raw-hadith-keyword";
import { filterHadithByRelevanceAnchors } from "./hadith-relevance";
import { normalizeCollectionSlug } from "@/lib/hadith/collection-slug";
import { normalizeQuery } from "./query-normalizer";
import { rerank } from "./reranker";
import type {
  EmbeddingPayload,
  QuranChunkMetadata,
  HadithChunkMetadata,
  IbadatChunkMetadata,
  KnowledgeChunkMetadata,
} from "@/types/schema";

const VECTOR_WEIGHT = 0.5;
const KEYWORD_WEIGHT = 0.35;
const TOPIC_WEIGHT = 0.15;

let _vectorStore: ReturnType<typeof createVectorStore> | null = null;
let _embeddingService: BgeEmbeddingService | null = null;
let _vectorStoreLoaded = false;

async function getVectorStore() {
  if (!_vectorStore) {
    _vectorStore = createVectorStore();
  }
  if (!_vectorStoreLoaded) {
    if ("load" in _vectorStore && typeof _vectorStore.load === "function") {
      await _vectorStore.load();
    }
    _vectorStoreLoaded = true;
  }
  return _vectorStore;
}

function getEmbeddingService(): BgeEmbeddingService {
  if (!_embeddingService) {
    _embeddingService = new BgeEmbeddingService();
  }
  return _embeddingService;
}

function keywordScore(chunk: EmbeddingPayload, tokens: string[]): number {
  const text = chunk.text.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (t.length < 2) continue;
    const tLower = t.toLowerCase();
    if (text.includes(tLower)) {
      score += 1;
      if (t.length >= 4) score += 0.5;
    }
  }
  return score;
}

function topicMatchScore(chunk: EmbeddingPayload, tokens: string[]): number {
  const topics = (chunk.metadata as { topics?: string[] }).topics ?? [];
  if (topics.length === 0) return 0;
  const tokenSet = new Set(tokens.map((t) => t.toLowerCase()));
  let matches = 0;
  for (const topic of topics) {
    if (tokenSet.has(topic.toLowerCase())) matches += 1;
  }
  return matches / Math.max(topics.length, 1);
}

function normalizeScore(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  return Math.min(1, score / Math.max(maxScore, 1));
}

export interface HybridSearchResult {
  /** Vector hits use `ChunkId`; raw-keyword fallback may use e.g. `raw-hadith:…`. */
  id: string;
  type: "quran" | "hadith" | "knowledge" | "ibadat";
  surah?: number;
  ayah?: number;
  arabic: string;
  urdu_translation: string;
  english_translation?: string;
  reference: string;
  score: number;
  collection?: string;
  book?: number;
  hadith_number?: number;
  sect?: "sunni" | "jafri";
  grade?: string;
  chapter?: string;
  narrator?: string;
  topic?: string;
  keywords?: string[];
  /** For knowledge/ibadat-only rows */
  title?: string;
  previewText?: string;
  category?: string;
}

export interface HybridSearchOptions {
  topK?: number;
  threshold?: number;
  useReranker?: boolean;
  quranOnly?: boolean;
  hadithOnly?: boolean;
  surah?: number;
  collection?: string;
  /** Filter hadith results by corpus (Sunni vs Jafari). */
  sect?: "sunni" | "jafri";
  /** Hadith grade (Sahih / Hasan / Daif / Unknown). */
  grade?: string;
  /** Substring match on narrator name (normalized). */
  narrator?: string;
  /** Substring match on topic / topics / keywords. */
  topic?: string;
  /** When true, rank purely by finalScore (no forced Quran/Hadith mix). Used for topic-style queries. */
  skipDiversity?: boolean;
  /** Override vector ANN pool size (default: 100 with reranker, 72 without — avoid 150+ without rerank). */
  vectorPoolSize?: number;
  /**
   * If set, this string is embedded for ANN (e.g. expanded topic synonyms). Rerank / display still use `query`.
   * Fixes weak single-word topic → hadith retrieval.
   */
  embeddingQuery?: string;
  /**
   * For hadithOnly: every returned hadith must match at least one of these
   * substrings/whole words in EN/Ur/Ar (Ahl al-Bayt figure scoping, etc.).
   */
  relevanceMustMatchAny?: string[];
}

function matchesHadithMetadataFilters(
  m: HadithChunkMetadata,
  opts: {
    collection?: string;
    sect?: "sunni" | "jafri";
    grade?: string;
    narrator?: string;
    topic?: string;
  }
): boolean {
  if (opts.collection) {
    const collId = normalizeCollectionSlug(opts.collection);
    const chunkCollId = normalizeCollectionSlug(m.collection);
    if (chunkCollId !== collId) return false;
  }
  if (opts.sect) {
    const sect = m.sect ?? "sunni";
    if (sect !== opts.sect) return false;
  }
  if (opts.grade) {
    const g = (m.grade ?? "Unknown").toLowerCase();
    if (g !== opts.grade.toLowerCase().trim()) return false;
  }
  if (opts.narrator?.trim()) {
    const n = (m.narrator ?? "").toLowerCase();
    if (!n.includes(opts.narrator.toLowerCase().trim())) return false;
  }
  if (opts.topic?.trim()) {
    const q = opts.topic.toLowerCase().trim();
    const inTopic = (m.topic ?? "").toLowerCase().includes(q);
    const inTopics = (m.topics ?? []).some((t) => t.toLowerCase().includes(q));
    const inKw = (m.keywords ?? []).some((k) => k.toLowerCase().includes(q));
    const enT = m.english_translation ?? (m as { english?: string }).english ?? "";
    const inText = `${m.arabic} ${m.urdu_translation} ${enT}`.toLowerCase().includes(q);
    if (!inTopic && !inTopics && !inKw && !inText) return false;
  }
  return true;
}

/**
 * Hybrid search: vector retrieval → rerank → hybrid scoring.
 */
export async function hybridSearch(
  query: string,
  options: HybridSearchOptions = {}
): Promise<HybridSearchResult[]> {
  const {
    topK = 10,
    threshold = 0.4,
    useReranker = true,
    quranOnly,
    hadithOnly,
    surah,
    collection,
    sect: sectFilter,
    grade: gradeFilter,
    narrator: narratorFilter,
    topic: topicFilter,
    skipDiversity = false,
    vectorPoolSize: vectorPoolSizeOpt,
    embeddingQuery: embeddingQueryOpt,
    relevanceMustMatchAny: relevanceMustMatchAnyOpt,
  } = options;

  const relAnchors = (relevanceMustMatchAnyOpt ?? [])
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const hadithRelPool = (n: number) =>
    relAnchors.length > 0 ? Math.min(120, Math.max(n * 5, 24)) : n;

  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  const vectorStore = await getVectorStore();
  const relForFilter = relAnchors.length > 0 ? relAnchors : undefined;
  if (!vectorStore.isReady()) {
    if (hadithOnly) {
      const raw = (await searchRawHadithKeyword(
        trimmed,
        hadithRelPool(topK)
      )) as HybridSearchResult[];
      return filterHadithByRelevanceAnchors(
        raw,
        relForFilter
      ).slice(0, topK);
    }
    return [];
  }

  const embeddingService = getEmbeddingService();
  const tokens = normalizeQuery(trimmed);

  const vectorSearchTopK =
    vectorPoolSizeOpt ?? (useReranker ? 100 : 72);

  const textForEmbedding = (() => {
    const e = embeddingQueryOpt?.trim();
    if (e && e.length >= 2) return e.slice(0, 4000);
    return trimmed;
  })();

  // Step 1: Vector retrieval (wider pool when reranker will shrink set)
  const queryVector = await embeddingService.embed(textForEmbedding);
  /** Type-scoped ANN so hadithOnly/quranOnly are not starved by the other corpus in global top-K. */
  const payloadType: "quran" | "hadith" | undefined = hadithOnly
    ? "hadith"
    : quranOnly
      ? "quran"
      : undefined;
  const vectorResults = await vectorStore.search(queryVector, {
    topK: vectorSearchTopK,
    threshold,
    payloadType,
  });

  // Step 2: Apply content filters (redundant if payloadType set; kept for safety)
  let candidates = vectorResults;
  if (quranOnly) {
    candidates = candidates.filter((r) => r.payload.type === "quran");
  }
  if (hadithOnly) {
    candidates = candidates.filter((r) => r.payload.type === "hadith");
  }
  if (surah != null && !isNaN(surah)) {
    candidates = candidates.filter((r) => {
      if (r.payload.type !== "quran") return false;
      const m = r.payload.metadata as QuranChunkMetadata;
      return m.surah === surah;
    });
  }
  const hasHadithMetaFilter =
    !!(collection?.trim() ||
      sectFilter ||
      gradeFilter?.trim() ||
      narratorFilter?.trim() ||
      topicFilter?.trim());

  if (hasHadithMetaFilter) {
    candidates = candidates.filter((r) => {
      if (r.payload.type !== "hadith") return !collection && !gradeFilter && !narratorFilter && !topicFilter;
      const m = r.payload.metadata as HadithChunkMetadata;
      return matchesHadithMetadataFilters(m, {
        collection: collection?.trim() || undefined,
        sect: sectFilter,
        grade: gradeFilter?.trim() || undefined,
        narrator: narratorFilter?.trim() || undefined,
        topic: topicFilter?.trim() || undefined,
      });
    });
  }

  if (candidates.length === 0) {
    if (hadithOnly) {
      const raw = (await searchRawHadithKeyword(
        trimmed,
        hadithRelPool(topK)
      )) as HybridSearchResult[];
      return filterHadithByRelevanceAnchors(
        raw,
        relForFilter
      ).slice(0, topK);
    }
    return [];
  }

  // Step 3: Rerank (optional) — cross-encoder relevance; fallback on failure
  let ranked = candidates;
  if (useReranker && candidates.length > topK) {
    try {
      ranked = await rerank(trimmed, candidates, Math.min(50, candidates.length));
    } catch (err) {
      console.warn("[hybrid-search] Reranker failed, using vector results:", (err as Error).message);
    }
  }

  // Step 4: Hybrid scoring (vector/rerank + keyword + topic)
  const maxKw = Math.max(...ranked.map((r) => keywordScore(r.payload, tokens)), 1);
  const maxTopic = Math.max(...ranked.map((r) => topicMatchScore(r.payload, tokens)), 0.001);
  const rerankScores = ranked.map((r) => r.score);
  const minR = Math.min(...rerankScores);
  const maxR = Math.max(...rerankScores);
  const rangeR = maxR - minR || 1;

  const withScores = ranked.map((r, i) => ({
    payload: r.payload,
    vectorScore: rangeR > 0 ? (r.score - minR) / rangeR : r.score,
    keywordScore: normalizeScore(keywordScore(r.payload, tokens), maxKw),
    topicScore: normalizeScore(topicMatchScore(r.payload, tokens), maxTopic),
  }));

  let scored = withScores
    .map((x) => ({
      payload: x.payload,
      finalScore:
        VECTOR_WEIGHT * x.vectorScore +
        KEYWORD_WEIGHT * x.keywordScore +
        TOPIC_WEIGHT * x.topicScore,
    }))
    .sort((a, b) => b.finalScore - a.finalScore);

  // Diversity: Quran + Hadith mix only when the pool is quran+hadith only (skip for ibadat/knowledge rows)
  const onlyQuranHadith = scored.every(
    (s) => s.payload.type === "quran" || s.payload.type === "hadith"
  );
  if (!skipDiversity && onlyQuranHadith && !quranOnly && !hadithOnly && scored.length > topK) {
    const quran = scored.filter((s) => s.payload.type === "quran");
    const hadith = scored.filter((s) => s.payload.type === "hadith");
    const perType = Math.ceil(topK / 2);
    const fromQuran = quran.slice(0, perType);
    const fromHadith = hadith.slice(0, perType);
    scored = [...fromQuran, ...fromHadith].sort((a, b) => b.finalScore - a.finalScore).slice(0, topK);
  } else {
    scored = scored.slice(0, topK);
  }

  // Step 5: Map to result structure
  const results: HybridSearchResult[] = [];
  const MIN_LEN = 20;

  for (const { payload, finalScore } of scored) {
    if (payload.type === "quran") {
      const m = payload.metadata as QuranChunkMetadata;
      if (!m.arabic || !m.urdu_translation || m.arabic.length < MIN_LEN || m.urdu_translation.length < MIN_LEN) {
        continue;
      }
      results.push({
        id: payload.id,
        type: "quran",
        surah: m.surah,
        ayah: m.ayah,
        arabic: m.arabic,
        urdu_translation: m.urdu_translation,
        english_translation: m.english_translation,
        reference: `${m.surah}:${m.ayah}`,
        score: finalScore,
      });
    } else if (payload.type === "hadith") {
      const m = payload.metadata as HadithChunkMetadata;
      const mExt = m as HadithChunkMetadata & { english?: string };
      const ur = (m.urdu_translation ?? "").trim();
      const en = (m.english_translation ?? mExt.english ?? "").trim();
      if (!m.arabic || m.arabic.length < MIN_LEN) {
        continue;
      }
      if (ur.length < MIN_LEN && en.length < MIN_LEN) {
        continue;
      }
      const primary = ur || en;
      results.push({
        id: payload.id,
        type: "hadith",
        arabic: m.arabic,
        urdu_translation: primary,
        english_translation: ur && en ? en : undefined,
        reference: m.reference,
        score: finalScore,
        collection: m.collection,
        book: m.book,
        hadith_number: m.hadith_number,
        sect: m.sect ?? "sunni",
        grade: m.grade ?? "Unknown",
        chapter: m.chapter,
        narrator: m.narrator,
        topic: m.topic,
        keywords: m.keywords,
      });
    } else {
      const text = (payload.text || "").trim();
      if (text.length < MIN_LEN) continue;
      if (payload.type === "knowledge") {
        const k = payload.metadata as KnowledgeChunkMetadata;
        results.push({
          id: payload.id,
          type: "knowledge",
          title: k.title,
          reference: `${k.category} — ${k.title}`,
          arabic: k.title,
          urdu_translation: text.slice(0, 2_000),
          previewText: text.slice(0, 2_000),
          score: finalScore,
          category: k.category,
        });
        continue;
      }
      if (payload.type === "ibadat") {
        const ib = payload.metadata as IbadatChunkMetadata;
        results.push({
          id: payload.id,
          type: "ibadat",
          title: ib.title,
          reference: ib.title ? `${ib.topic} — ${ib.title}` : String(ib.topic),
          arabic: ib.arabic || ib.title || String(ib.topic),
          urdu_translation: ib.urdu || text.slice(0, 2_000),
          previewText: text.slice(0, 2_000),
          score: finalScore,
        });
      }
    }
  }

  let out = filterHadithByRelevanceAnchors(results, relForFilter);

  if (hadithOnly && out.length === 0) {
    const raw = (await searchRawHadithKeyword(
      trimmed,
      hadithRelPool(topK)
    )) as HybridSearchResult[];
    out = filterHadithByRelevanceAnchors(raw, relForFilter).slice(0, topK);
  }

  if (hadithOnly) {
    out = out.slice(0, topK);
  }

  return out;
}
