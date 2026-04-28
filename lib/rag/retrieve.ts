/**
 * RAG retrieval — vector search → hybrid ranking → threshold → intent pick → top-N chunks
 *
 * Hybrid score (0–1):
 *   0.70 * vectorSimilarity + 0.15 * keywordOverlap + 0.10 * sourcePriority + 0.05 * intentRelevance
 */

import type { EmbeddingPayload, RetrievalFilters } from "@/types";
import type { HadithChunkMetadata } from "@/types/schema";
import type { ChatIntent } from "@/lib/chat/intent";
import { EMBEDDING_VERSION } from "@/types/schema";
import type { IEmbeddingService } from "@/lib/embeddings/embedding-service";
import type { IVectorStore } from "@/lib/vector-store/interface";
import type { SearchResult, VectorStoreSearchOptions } from "@/lib/vector-store/types";
import { formatChunkReferenceLine } from "@/lib/rag/chunk-source-fields";
import { ragLog } from "@/lib/rag/rag-log";

export interface RetrieveOptions {
  topK?: number;
  limit?: number;
  finalLimit?: number;
  vectorPoolSize?: number;
  threshold?: number;
  embeddingVersion?: string;
  filters?: RetrievalFilters;
  /** Tie-break: prefer Quran chunks when hybrid scores tie */
  preferQuran?: boolean;
  /** Tie-break: prefer stronger hadith grades when hybrid scores tie */
  preferSahih?: boolean;
  keywordBoostQuery?: string;
  intent?: ChatIntent;
  /**
   * When intent allows both Quran and hadith, guarantee minimum slots so hadith is not
   * starved (hybrid + preferQuran otherwise fills the list with only ayahs).
   * Default: true for general / knowledge / ibadat; ignored for quran- or hadith-only.
   */
  scriptureDiversity?: boolean;
  /** With scriptureDiversity, min hadith slots (if pool has any). */
  minHadithSlots?: number;
  /** With scriptureDiversity, min Qur'an slots (if pool has any). */
  minQuranSlots?: number;
  /** With scriptureDiversity for `ibadat` intent, min ibadat guide slots (e.g. namaz steps). */
  minIbadatSlots?: number;
}

/** Hybrid weights (must sum to 1). */
const W_VECTOR = 0.7;
const W_KEYWORD = 0.15;
const W_SOURCE = 0.1;
const W_RELEVANCE = 0.05;

const DEFAULT_VECTOR_POOL = 80;
const DEFAULT_FINAL_LIMIT = 6;
/** Minimum hybrid score; relaxed if too few results remain */
const DEFAULT_THRESHOLD = 0.5;

function gradeSortKey(grade: HadithChunkMetadata["grade"]): number {
  switch (grade) {
    case "Sahih":
      return 0;
    case "Hasan":
      return 1;
    case "Daif":
      return 2;
    default:
      return 3;
  }
}

/** Small additive rank bonus by chunk type (post–hybrid blend). */
function typeSourceBonus(
  t: "quran" | "hadith" | "ibadat" | "knowledge" | "history"
): number {
  if (t === "quran") return 0.12;
  if (t === "hadith") return 0.08;
  if (t === "history") return 0.04;
  return 0;
}

function keywordOverlapScore(chunkText: string, boostBlob: string): number {
  const words = boostBlob
    .toLowerCase()
    .split(/[\s,.|]+/)
    .filter((w) => w.length > 2);
  if (words.length === 0) return 0;
  const lower = chunkText.toLowerCase();
  let hits = 0;
  const seen = new Set<string>();
  for (const w of words) {
    if (seen.has(w)) continue;
    seen.add(w);
    if (lower.includes(w)) hits++;
  }
  return hits / Math.min(words.length, 40);
}

/** For ibadat queries, do not let generic Qur'an ayahs drown out hadith/ibadat practice text. */
function sourcePriorityScore(p: EmbeddingPayload, intent?: ChatIntent): number {
  if (p.type === "quran" && intent === "ibadat") {
    return 0.8;
  }
  if (p.type === "quran") return 1;
  if (p.type === "knowledge") return 0.63;
  if (p.type === "history") return 0.58;
  if (p.type === "ibadat") {
    return intent === "ibadat" ? 0.9 : 0.55;
  }
  if (p.type === "hadith") {
    const g = (p.metadata as HadithChunkMetadata).grade ?? "Unknown";
    if (g === "Sahih") return 0.92;
    if (g === "Hasan") return 0.76;
    if (g === "Daif") return 0.5;
    return 0.64;
  }
  return 0.5;
}

function intentRelevanceScore(p: EmbeddingPayload, intent?: ChatIntent): number {
  if (!intent || intent === "unknown") return 0.72;
  if (intent === "quran" && p.type === "quran") return 1;
  if (intent === "hadith" && p.type === "hadith") return 1;
  if (intent === "knowledge" && p.type === "knowledge") return 1;
  if (intent === "knowledge" && p.type === "history") return 0.9;
  if (intent === "general" && p.type === "history") return 0.86;
  if (intent === "ibadat" && (p.type === "ibadat" || p.type === "hadith")) return 0.95;
  if (intent === "ibadat" && p.type === "quran") return 0.72;
  // Biography/entities: still reward scripture (was 0.45 — drowned in hybrid vs knowledge-only)
  if (intent === "knowledge" && (p.type === "hadith" || p.type === "quran")) return 0.78;
  if (intent === "general") return 0.82;
  if (p.type === "history") return 0.48;
  return 0.48;
}

function hybridScore(
  vectorSim: number,
  payload: EmbeddingPayload,
  keywordBlob: string,
  intent?: ChatIntent
): number {
  const vec = Math.max(0, Math.min(1, vectorSim));
  const kw = keywordOverlapScore(payload.text, keywordBlob);
  const rel = intentRelevanceScore(payload, intent);
  const src = sourcePriorityScore(payload, intent);
  return (
    W_VECTOR * vec +
    W_KEYWORD * kw +
    W_SOURCE * src +
    W_RELEVANCE * rel
  );
}

type ScoredHit = SearchResult & { vectorSimilarity: number; hybrid: number };

/**
 * When a single global `threshold` is applied, high-scoring Qur'an can pass while
 * all hadith stay below the bar — [pickIntentChunks] then has nothing to take for minHadith.
 * Back-fill the pool from the full ranked list (hadith that failed the threshold).
 */
function replenishHadithInPool(
  pool: ScoredHit[],
  fullRanked: ScoredHit[],
  minWanted: number
): ScoredHit[] {
  if (minWanted <= 0) return pool;
  const inPool = pool.filter((r) => r.payload.type === "hadith").length;
  if (inPool >= minWanted) return pool;
  const idSet = new Set(pool.map((r) => r.payload.id));
  const need = minWanted - inPool;
  const extra = fullRanked
    .filter((r) => r.payload.type === "hadith" && !idSet.has(r.payload.id))
    .sort((a, b) => b.hybrid - a.hybrid)
    .slice(0, need + 3);
  if (extra.length === 0) return pool;
  const merged = [...pool, ...extra];
  return merged.sort((a, b) => b.hybrid - a.hybrid);
}

function rankByHybrid(
  results: SearchResult[],
  keywordBlob: string,
  intent: ChatIntent | undefined,
  preferQuran: boolean,
  preferSahih: boolean
): ScoredHit[] {
  const scored: ScoredHit[] = results.map((r) => {
    const vectorSimilarity = Math.max(0, Math.min(1, r.score));
    const base = hybridScore(vectorSimilarity, r.payload, keywordBlob, intent);
    const hybrid = Math.min(1, base + typeSourceBonus(r.payload.type));
    return { ...r, score: hybrid, vectorSimilarity, hybrid };
  });
  scored.sort((a, b) => {
    if (Math.abs(b.hybrid - a.hybrid) > 1e-9) return b.hybrid - a.hybrid;
    if (preferQuran) {
      const aq = a.payload.type === "quran" ? 0 : 1;
      const bq = b.payload.type === "quran" ? 0 : 1;
      if (aq !== bq) return aq - bq;
    }
    if (preferSahih && a.payload.type === "hadith" && b.payload.type === "hadith") {
      const ga = gradeSortKey((a.payload.metadata as HadithChunkMetadata).grade);
      const gb = gradeSortKey((b.payload.metadata as HadithChunkMetadata).grade);
      if (ga !== gb) return ga - gb;
    }
    return b.vectorSimilarity - a.vectorSimilarity;
  });
  return scored;
}

function intentAllowedTypes(
  intent: ChatIntent | undefined
): Set<"quran" | "hadith" | "ibadat" | "knowledge" | "history"> | null {
  if (!intent || intent === "unknown") return null;
  switch (intent) {
    case "quran":
      return new Set(["quran"]);
    case "hadith":
      return new Set(["hadith"]);
    case "ibadat":
      return new Set(["ibadat", "hadith", "quran"]);
    case "knowledge":
      return new Set(["knowledge", "quran", "hadith", "history"]);
    case "general":
      return new Set(["quran", "hadith", "ibadat", "knowledge", "history"]);
    default:
      return null;
  }
}

function historyQueryLooksRelevant(q: string): boolean {
  const s = q.toLowerCase();
  const keys = [
    "caliph",
    "khalifa",
    "khilafat",
    "khilafah",
    "rashidun",
    "rightly guided",
    "umayyad",
    "abbasid",
    "umar",
    "abu bakr",
    "uthman",
    "utman",
    "ali ",
    "muawiya",
    "muawiyah",
    "harun",
    "baghdad",
    "damascus",
    "tarikh",
    "tareekh",
    "history",
    "historical",
    "hijrah",
    "hijri",
    "dynasty",
    "sultan",
    "empire",
    "khalif",
  ];
  return keys.some((k) => s.includes(k));
}

function maxQuranHadithHybrid(ranked: ScoredHit[]): number {
  let m = 0;
  for (const r of ranked) {
    if (r.payload.type === "quran" || r.payload.type === "hadith") {
      m = Math.max(m, r.hybrid);
    }
  }
  return m;
}

/** Drop history when scripture matches are strong unless the query looks historical. */
function applyHistoryRetrievalPolicy(query: string, ranked: ScoredHit[]): ScoredHit[] {
  const strong = maxQuranHadithHybrid(ranked) >= 0.58;
  if (!strong || historyQueryLooksRelevant(query)) return ranked;
  return ranked.filter((r) => r.payload.type !== "history");
}

const DEFAULT_MIN_H = 2;
const DEFAULT_MIN_Q = 1;
const DEFAULT_MIN_IBADAT = 0;

/**
 * Picks from ranked list with optional scripture mix (Quran + hadith) for mixed intents.
 * Without this, `preferQuran` + source score bias can leave 0 hadith in context.
 */
function pickIntentChunks(
  ranked: ScoredHit[],
  intent: ChatIntent | undefined,
  finalLimit: number,
  opts: {
    scriptureDiversity: boolean;
    minHadith: number;
    minQuran: number;
    minIbadat: number;
  }
): ScoredHit[] {
  const allow = intentAllowedTypes(intent);
  const seen = new Set<string>();
  const out: ScoredHit[] = [];

  const pushUnique = (r: ScoredHit) => {
    if (out.length >= finalLimit) return;
    const id = r.payload.id;
    if (seen.has(id)) return;
    seen.add(id);
    out.push(r);
  };

  const useDiversity =
    opts.scriptureDiversity && allow != null && (intent === "general" || intent === "knowledge" || intent === "ibadat");

  const isAllowedType = (t: string) =>
    t === "quran" ||
    t === "hadith" ||
    t === "ibadat" ||
    t === "knowledge" ||
    t === "history";

  if (useDiversity && allow!.has("ibadat") && intent === "ibadat" && opts.minIbadat > 0) {
    let ib = 0;
    for (const r of ranked) {
      const t = r.payload.type;
      if (!isAllowedType(t)) continue;
      if (!allow!.has(t as "quran" | "hadith" | "ibadat" | "knowledge" | "history")) continue;
      if (ib < opts.minIbadat && t === "ibadat") {
        pushUnique(r);
        ib++;
      }
    }
  }

  if (useDiversity && allow!.has("hadith")) {
    let h = 0;
    for (const r of ranked) {
      const t = r.payload.type;
      if (!isAllowedType(t)) continue;
      if (!allow!.has(t as "quran" | "hadith" | "ibadat" | "knowledge" | "history")) continue;
      if (h < opts.minHadith && t === "hadith") {
        pushUnique(r);
        h++;
      }
    }
  }

  if (useDiversity && allow!.has("quran")) {
    let q = 0;
    for (const r of ranked) {
      const t = r.payload.type;
      if (!isAllowedType(t)) continue;
      if (!allow!.has(t as "quran" | "hadith" | "ibadat" | "knowledge" | "history")) continue;
      if (q < opts.minQuran && t === "quran") {
        pushUnique(r);
        q++;
      }
    }
  }

  if (allow) {
    for (const r of ranked) {
      const t = r.payload.type;
      if (!isAllowedType(t)) continue;
      if (!allow.has(t as "quran" | "hadith" | "ibadat" | "knowledge" | "history")) continue;
      pushUnique(r);
    }
  } else {
    for (const r of ranked) {
      pushUnique(r);
    }
  }

  if (out.length >= finalLimit) return out;

  for (const r of ranked) {
    pushUnique(r);
  }

  return out;
}

export interface RetrievedChunk {
  payload: EmbeddingPayload;
  /** Hybrid score (primary) */
  score: number;
  /** Raw cosine / vector similarity from the store */
  vectorSimilarity: number;
}

export interface RetrievedContext {
  chunks: RetrievedChunk[];
}

async function embedQueryWithRetry(
  embeddingService: IEmbeddingService,
  query: string
): Promise<number[]> {
  try {
    return await embeddingService.embed(query);
  } catch (e) {
    ragLog("retrieve.embed_retry", { error: String(e) });
    await new Promise((r) => setTimeout(r, 150));
    return await embeddingService.embed(query);
  }
}

/** Same chunk id in multiple type-filtered searches → keep the hit with highest raw similarity. */
function mergeSearchResultsByMaxScore(...batches: SearchResult[][]): SearchResult[] {
  const best = new Map<string, SearchResult>();
  for (const batch of batches) {
    for (const r of batch) {
      const id = r.payload.id;
      const prev = best.get(id);
      if (!prev || r.score > prev.score) {
        best.set(id, r);
      }
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score);
}

/**
 * Global top-K over all chunks is often Quran-only; hadith never enters the pool. Run parallel
 * ANN per `payload.type` and merge. See `VectorStoreSearchOptions.payloadType` comment in types.
 */
function legK(pool: number, frac: number, floor = 6): number {
  return Math.max(floor, Math.min(120, Math.ceil(pool * frac)));
}

async function stratifiedTypeSearch(
  vectorStore: IVectorStore,
  queryVector: number[],
  vectorPoolSize: number,
  embeddingVersion: string,
  intent?: ChatIntent
): Promise<SearchResult[]> {
  const pool = Math.max(32, vectorPoolSize);
  const ibadatHeavy = intent === "ibadat";
  const perHadith = ibadatHeavy
    ? legK(pool, 0.38, 8)
    : legK(pool, 0.25, 8);
  const perQuran = ibadatHeavy
    ? legK(pool, 0.16, 6)
    : legK(pool, 0.25, 8);
  const perIbadat = ibadatHeavy
    ? legK(pool, 0.3, 8)
    : legK(pool, 0.25, 8);
  const perKnow = ibadatHeavy
    ? legK(pool, 0.14, 4)
    : legK(pool, 0.22, 6);
  const perHistory = legK(pool, 0.18, 6);

  const base = (k: number): VectorStoreSearchOptions => ({
    topK: k,
    threshold: 0,
    embeddingVersion,
  });
  const [hadith, quran, knowledge, ibadat, history] = await Promise.all([
    vectorStore.search(queryVector, { ...base(perHadith), payloadType: "hadith" }),
    vectorStore.search(queryVector, { ...base(perQuran), payloadType: "quran" }),
    vectorStore.search(queryVector, { ...base(perKnow), payloadType: "knowledge" }),
    vectorStore.search(queryVector, { ...base(perIbadat), payloadType: "ibadat" }),
    vectorStore.search(queryVector, { ...base(perHistory), payloadType: "history" }),
  ]);
  ragLog("retrieve.vector_hits", {
    stratified: true,
    ibadatHeavy: ibadatHeavy || false,
    perHadith,
    perQuran,
    perIbadat,
    perKnow,
    perHistory,
    hadith: hadith.length,
    quran: quran.length,
    knowledge: knowledge.length,
    ibadat: ibadat.length,
    history: history.length,
  });
  return mergeSearchResultsByMaxScore(hadith, quran, knowledge, ibadat, history);
}

/**
 * Retrieve relevant context: wide pool → hybrid rank → threshold → intent pick → top finalLimit.
 */
export async function retrieveRelevantContext(
  query: string,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore,
  options: RetrieveOptions = {}
): Promise<RetrievedContext> {
  const {
    topK: topKOpt,
    limit,
    finalLimit: finalLimitOpt,
    vectorPoolSize = DEFAULT_VECTOR_POOL,
    threshold = DEFAULT_THRESHOLD,
    embeddingVersion = EMBEDDING_VERSION,
    filters = {},
    keywordBoostQuery,
    intent,
    preferQuran = true,
    preferSahih = true,
    scriptureDiversity: scriptureDiversityOpt,
    minHadithSlots,
    minQuranSlots,
    minIbadatSlots,
  } = options;

  const scriptureDiversity = scriptureDiversityOpt ?? true;
  const minHadith = minHadithSlots ?? DEFAULT_MIN_H;
  const minQuran = minQuranSlots ?? DEFAULT_MIN_Q;
  const minIbadat =
    minIbadatSlots ?? (intent === "ibadat" ? 2 : DEFAULT_MIN_IBADAT);

  const finalLimit = finalLimitOpt ?? limit ?? topKOpt ?? DEFAULT_FINAL_LIMIT;

  if (
    "load" in vectorStore &&
    typeof (vectorStore as { load: () => Promise<void> }).load === "function"
  ) {
    await (vectorStore as { load: () => Promise<void> }).load();
  }

  if (!vectorStore.isReady()) {
    ragLog("retrieve.start", { ready: false });
    return { chunks: [] };
  }

  ragLog("retrieve.start", {
    finalLimit,
    vectorPoolSize,
    threshold,
    intent: intent ?? "unknown",
  });

  let queryVector: number[];
  try {
    queryVector = await embedQueryWithRetry(embeddingService, query);
    ragLog("retrieve.embed_ok", { dim: queryVector.length });
  } catch (e) {
    ragLog("retrieve.embed_ok", { error: String(e) });
    return { chunks: [] };
  }

  let results: SearchResult[];
  if (filters.quranOnly) {
    results = await vectorStore.search(queryVector, {
      topK: vectorPoolSize,
      threshold: 0,
      embeddingVersion,
      payloadType: "quran",
    });
  } else if (filters.hadithOnly) {
    results = await vectorStore.search(queryVector, {
      topK: vectorPoolSize,
      threshold: 0,
      embeddingVersion,
      payloadType: "hadith",
    });
  } else if (intent === "quran") {
    results = await vectorStore.search(queryVector, {
      topK: vectorPoolSize,
      threshold: 0,
      embeddingVersion,
      payloadType: "quran",
    });
  } else if (intent === "hadith") {
    results = await vectorStore.search(queryVector, {
      topK: vectorPoolSize,
      threshold: 0,
      embeddingVersion,
      payloadType: "hadith",
    });
  } else {
    // general | knowledge | ibadat | unknown — stratified so hadith is not muscled out of top-K
    results = await stratifiedTypeSearch(
      vectorStore,
      queryVector,
      vectorPoolSize,
      embeddingVersion,
      intent
    );
  }

  ragLog("retrieve.vector_hits", { count: results.length, stratified: intent !== "quran" && intent !== "hadith" && !filters.quranOnly && !filters.hadithOnly });

  if (filters.quranOnly) {
    results = results.filter((r) => r.payload.type === "quran");
  }
  if (filters.hadithOnly) {
    results = results.filter((r) => r.payload.type === "hadith");
  }
  if (filters.hadithSect) {
    const want = filters.hadithSect;
    results = results.filter((r) => {
      if (r.payload.type !== "hadith") return true;
      const m = r.payload.metadata as HadithChunkMetadata;
      const sect = m.sect ?? "sunni";
      return sect === want;
    });
  }

  const boostBlob = `${query} ${keywordBoostQuery ?? ""}`.trim();
  const ranked = rankByHybrid(results, boostBlob, intent, preferQuran, preferSahih);
  const rankedWithHistoryPolicy = applyHistoryRetrievalPolicy(query, ranked);

  let afterThreshold = rankedWithHistoryPolicy;
  if (threshold > 0) {
    const filtered = rankedWithHistoryPolicy.filter((r) => r.hybrid >= threshold);
    if (filtered.length === 0 && rankedWithHistoryPolicy.length > 0) {
      ragLog("retrieve.threshold_relax", { reason: "none_above_threshold" });
      afterThreshold = rankedWithHistoryPolicy;
    } else {
      afterThreshold = filtered;
    }
  }

  const pickIntent: ChatIntent =
    intent == null || intent === "unknown" ? "general" : intent;
  const minHForDiversity =
    pickIntent === "ibadat" ? Math.max(minHadith, 4) : minHadith;
  let poolForPick = afterThreshold;
  if (
    scriptureDiversity &&
    !filters.quranOnly &&
    (pickIntent === "general" ||
      pickIntent === "knowledge" ||
      pickIntent === "ibadat")
  ) {
    poolForPick = replenishHadithInPool(
      afterThreshold,
      rankedWithHistoryPolicy,
      minHForDiversity
    );
  }
  ragLog("retrieve.after_threshold", {
    count: afterThreshold.length,
    pickPoolSize: poolForPick.length,
    ...(poolForPick.length > afterThreshold.length
      ? {
          hadithPoolReplenish: {
            before: afterThreshold.length,
            after: poolForPick.length,
            minH: minHForDiversity,
          },
        }
      : {}),
  });

  const picked = pickIntentChunks(poolForPick, pickIntent, finalLimit, {
    scriptureDiversity,
    minHadith: minHForDiversity,
    minQuran,
    minIbadat,
  });

  ragLog("retrieve.picked", {
    ids: picked.map((p) => p.payload.id),
    hybrids: picked.map((p) => p.hybrid),
  });

  const chunks: RetrievedChunk[] = picked.map((r) => ({
    payload: r.payload,
    score: r.hybrid,
    vectorSimilarity: r.vectorSimilarity,
  }));

  return { chunks };
}

const APPROX_CHARS_PER_TOKEN = 4;

/** Order chunks so hadith/ibadat are not cut off by the context token cap (Quran/knowledge are often longer). */
const TYPE_CONTEXT_PRIORITY: Record<EmbeddingPayload["type"], number> = {
  hadith: 0,
  ibadat: 1,
  quran: 2,
  history: 2.5,
  knowledge: 3,
};

export function prioritizeRetrievedChunksForContext(
  chunks: RetrievedChunk[]
): RetrievedChunk[] {
  return [...chunks].sort((a, b) => {
    const pa = TYPE_CONTEXT_PRIORITY[a.payload.type] ?? 9;
    const pb = TYPE_CONTEXT_PRIORITY[b.payload.type] ?? 9;
    if (pa !== pb) return pa - pb;
    return b.score - a.score;
  });
}

/** Legacy wrapper — forwards to structured context. */
export function buildContextString(
  chunks: Array<{
    payload: EmbeddingPayload;
    score: number;
    vectorSimilarity?: number;
  }>,
  maxTokens: number
): string {
  const full: RetrievedChunk[] = chunks.map((c) => ({
    payload: c.payload,
    score: c.score,
    vectorSimilarity: c.vectorSimilarity ?? c.score,
  }));
  return buildStructuredContextString(full, maxTokens);
}

/**
 * Context for LLM: labeled sources with reference metadata + body text.
 */
export function buildStructuredContextString(
  chunks: RetrievedChunk[],
  maxTokens: number
): string {
  const parts: string[] = [];
  let tokenCount = 0;
  const ordered = prioritizeRetrievedChunksForContext(chunks);

  for (let i = 0; i < ordered.length; i++) {
    const { payload, score, vectorSimilarity } = ordered[i]!;
    const refLine = formatChunkReferenceLine(payload);
    const header = `[Source ${i + 1} | ${payload.type} | ${refLine} | hybrid=${score.toFixed(3)} vector=${vectorSimilarity.toFixed(3)}]\n`;
    const body = payload.text.trim();
    const block = `${header}${body}`;
    const tokens = Math.ceil(block.length / APPROX_CHARS_PER_TOKEN);

    if (tokenCount + tokens > maxTokens) break;

    parts.push(block);
    tokenCount += tokens;
  }

  const joined = parts.join("\n\n---\n\n");
  ragLog("context.built", {
    chunks: parts.length,
    approxTokens: tokenCount,
  });
  return joined;
}
