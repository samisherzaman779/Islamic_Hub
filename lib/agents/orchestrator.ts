/**
 * Orchestrator — expanded query → retrieval (with retry) → soft relevance → ScholarAgent
 */

import { expandUserQuery } from "@/lib/chat/query-understanding";
import { lowConfidenceWarning, modelEmptyAnswerFallback } from "@/lib/chat/language";
import { detectIntent, type ChatIntent } from "@/lib/chat/intent";
import {
  retrieveRelevantContext,
  buildStructuredContextString,
  filterRelevantScoredChunks,
} from "@/lib/rag";
import {
  chatHybridSearchFallback,
  augmentRetrievedWithHadith,
} from "@/lib/rag/hybrid-chat-fallback";
import {
  mergeStrippedHadith,
  minHadithToPreserve,
  shouldSkipHadithTopUp,
} from "@/lib/rag/merge-hadith-after-filter";
import { buildChatAppResourceBlock } from "@/lib/chat/app-resource-hints";
import { isFigureOrBiographyQuery } from "@/lib/chat/figure-biography-query";
import {
  resolveSiteProfileHints,
  injectProfileKnowledgeFromHints,
} from "@/lib/chat/site-profile-hints";
import { computeRetrievalConfidence } from "@/lib/rag/confidence";
import { ragLog } from "@/lib/rag/rag-log";
import { runScholarAgent, type AnswerMode } from "./scholar-agent";
import { runExplanationAgent } from "./explanation-agent";
import { injectHadithCitationsFromRetrieval } from "./inject-hadith-citations";
import type { ScholarResponse } from "@/types/chat";
import type { RetrievalFilters } from "@/types";
import type { IEmbeddingService } from "@/lib/embeddings/embedding-service";
import type { IVectorStore } from "@/lib/vector-store/interface";

const DEFAULT_CONTEXT_TOKENS = 2200;

export interface OrchestratorOptions {
  topK?: number;
  threshold?: number;
  contextMaxTokens?: number;
  filters?: RetrievalFilters;
}

export interface IslamicChatPipelineOptions {
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  responseLanguage?: "ur" | "ar" | "en";
  intent?: ChatIntent;
  finalLimit?: number;
  vectorPoolSize?: number;
  retrievalThreshold?: number;
  /** When omitted, only true for `quran` intent (avoids crowding out hadith for general queries). */
  preferQuran?: boolean;
  preferSahih?: boolean;
  contextMaxTokens?: number;
  filters?: RetrievalFilters;
  answerMode?: AnswerMode;
}

export type IslamicChatPipelineResult =
  | { kind: "no_context" }
  | { kind: "ok"; response: ScholarResponse };

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function retrieveWithRetry(
  expanded: string,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore,
  opts: Parameters<typeof retrieveRelevantContext>[3]
): Promise<Awaited<ReturnType<typeof retrieveRelevantContext>>> {
  try {
    return await retrieveRelevantContext(
      expanded,
      embeddingService,
      vectorStore,
      opts
    );
  } catch (e) {
    ragLog("retrieve.retry", { error: String(e) });
    await sleep(250);
    return await retrieveRelevantContext(
      expanded,
      embeddingService,
      vectorStore,
      opts
    );
  }
}

/**
 * Chat: expand query → retrieve → soft relevance filter → structured context → scholar.
 */
export async function runIslamicChatPipeline(
  query: string,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore,
  options: IslamicChatPipelineOptions = {}
): Promise<IslamicChatPipelineResult> {
  const {
    history,
    responseLanguage = "en",
    finalLimit = 6,
    vectorPoolSize = 80,
    retrievalThreshold = 0.42,
    preferQuran: preferQuranOpt,
    preferSahih = true,
    contextMaxTokens = DEFAULT_CONTEXT_TOKENS,
    filters = {},
    answerMode = "default",
    intent: intentOpt,
  } = options;

  const intent = intentOpt ?? detectIntent(query);
  const expanded = expandUserQuery(query);
  const figureBiographyQ = isFigureOrBiographyQuery(query);

  // Only tie-break toward Qur'an for explicit surah/ayah style queries; otherwise
  // hybrid scoring + that tie-break can exclude hadith from all context slots.
  const preferQuran = preferQuranOpt ?? intent === "quran";

  let effFinal = finalLimit;
  let effPool = vectorPoolSize;
  let effThreshold = retrievalThreshold;
  if (intent === "knowledge" || figureBiographyQ) {
    effFinal = Math.max(finalLimit, 8);
    effPool = Math.max(vectorPoolSize, 96);
    effThreshold = Math.min(effThreshold, 0.45);
  }
  if (intent === "general" || intent === "ibadat" || intent === "unknown") {
    effFinal = Math.max(effFinal, 8);
    effPool = Math.max(effPool, 100);
    effThreshold = Math.min(effThreshold, 0.4);
  }
  if (intent === "hadith") {
    effFinal = Math.max(effFinal, 10);
    effPool = Math.max(effPool, 120);
    effThreshold = Math.min(effThreshold, 0.38);
  }
  if (intent === "ibadat") {
    effFinal = Math.max(effFinal, 12);
    effPool = Math.max(effPool, 128);
    effThreshold = Math.min(effThreshold, 0.36);
  }

  let { chunks } = await retrieveWithRetry(
    expanded,
    embeddingService,
    vectorStore,
    {
      finalLimit: effFinal,
      vectorPoolSize: effPool,
      threshold: effThreshold,
      preferQuran,
      preferSahih,
      keywordBoostQuery: expanded,
      filters,
      intent,
      scriptureDiversity: true,
      minHadithSlots: intent === "ibadat" ? 4 : 2,
      minQuranSlots: figureBiographyQ || intent === "knowledge" ? 2 : 1,
      minIbadatSlots: intent === "ibadat" ? 2 : 0,
    }
  );

  if (!chunks.length) {
    try {
      const fallback = await chatHybridSearchFallback(query, expanded, intent);
      chunks = fallback;
    } catch (e) {
      ragLog("retrieve.retry", { stage: "hybrid_chat_fallback", error: String(e) });
    }
  }

  if (!chunks.length) {
    return { kind: "no_context" };
  }

  let working = await filterRelevantScoredChunks(query, chunks);
  let lowConfidence = false;
  if (working.length === 0) {
    working = chunks.slice(0, effFinal);
    lowConfidence = true;
  }

  const hadithTiers = minHadithToPreserve(intent);
  if (!shouldSkipHadithTopUp(intent, filters) && hadithTiers.merge > 0) {
    working = mergeStrippedHadith(
      chunks,
      working,
      hadithTiers.merge,
      16
    );
  }

  if (!shouldSkipHadithTopUp(intent, filters) && hadithTiers.augment > 0) {
    const have = working.filter((c) => c.payload.type === "hadith").length;
    if (have < hadithTiers.augment) {
      try {
        working = await augmentRetrievedWithHadith(
          query,
          expanded,
          working,
          hadithTiers.augment,
          16,
          { boostMode: figureBiographyQ ? "figure" : "worship" }
        );
      } catch (e) {
        ragLog("retrieve.retry", { stage: "hadith_augment", error: String(e) });
      }
    }
  }

  const confidenceScore = computeRetrievalConfidence(working);

  const appLang: "ur" | "ar" | "en" =
    responseLanguage === "ur" ? "ur" : responseLanguage === "ar" ? "ar" : "en";
  const [staticAppBlock, profileHints] = await Promise.all([
    Promise.resolve(buildChatAppResourceBlock(query, appLang)),
    resolveSiteProfileHints(query, appLang),
  ]);
  const appBlock = [staticAppBlock, profileHints.text].filter(Boolean).join("\n\n");
  const tokenBudget =
    appBlock.length > 0
      ? Math.max(1_200, contextMaxTokens - Math.ceil(appBlock.length / 3.5))
      : contextMaxTokens;
  const bodyContext = buildStructuredContextString(working, tokenBudget);
  const context = appBlock
    ? `${appBlock}\n\n---\n\n${bodyContext}`.trim()
    : bodyContext;
  if (!context.trim()) {
    return { kind: "no_context" };
  }

  let response = await runScholarAgent(query, context, {
    history,
    responseLanguage,
    answerMode,
    lowConfidence,
    temperature: 0.35,
    maxTokens: 2048,
  });

  if (!shouldSkipHadithTopUp(intent, filters)) {
    response = injectHadithCitationsFromRetrieval(response, working);
  }
  response = injectProfileKnowledgeFromHints(response, profileHints.top, appLang);

  let effectiveLow = lowConfidence || confidenceScore < 0.38;
  if (!response.answer?.trim() && working.length > 0) {
    response = {
      ...response,
      answer: modelEmptyAnswerFallback(responseLanguage),
    };
    effectiveLow = true;
  }

  if (effectiveLow) {
    response = {
      ...response,
      lowConfidence: true,
      lowConfidenceFlag: true,
      warning: lowConfidenceWarning(responseLanguage),
      warningMessage: lowConfidenceWarning(responseLanguage),
    };
  }

  response = {
    ...response,
    confidenceScore,
  };

  response = await runExplanationAgent(response);

  const hasContent =
    (response.answer && response.answer.trim().length > 0) ||
    (response.citations && response.citations.length > 0);
  if (!hasContent) {
    return { kind: "no_context" };
  }

  return { kind: "ok", response };
}

/**
 * Legacy single-query pipeline (no expansion, stricter threshold).
 */
export async function runIslamicKnowledgeAgent(
  query: string,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore,
  options: OrchestratorOptions = {}
): Promise<ScholarResponse> {
  const {
    topK = 5,
    threshold = 0.5,
    contextMaxTokens = DEFAULT_CONTEXT_TOKENS,
    filters = {},
  } = options;

  const { chunks } = await retrieveRelevantContext(query, embeddingService, vectorStore, {
    finalLimit: topK,
    vectorPoolSize: Math.max(topK * 3, 40),
    threshold,
    preferQuran: false,
    preferSahih: false,
    filters,
  });

  const filteredChunks = await filterRelevantScoredChunks(query, chunks);

  const context = buildStructuredContextString(
    filteredChunks.length ? filteredChunks : chunks,
    contextMaxTokens
  );

  const scholarResponse = await runScholarAgent(query, context, {
    responseLanguage: "en",
    answerMode: "default",
    lowConfidence: false,
  });

  return await runExplanationAgent({
    ...scholarResponse,
    confidenceScore: computeRetrievalConfidence(
      filteredChunks.length ? filteredChunks : chunks
    ),
  });
}
