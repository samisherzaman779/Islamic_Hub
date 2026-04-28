/**
 * RetrievalAgent — Invokes RAG layer for context retrieval
 * Used by Orchestrator. Thin wrapper over retrieveRelevantContext + buildContextString.
 */

import { retrieveRelevantContext, buildContextString } from "@/lib/rag";
import type { IEmbeddingService } from "@/lib/embeddings/embedding-service";
import type { IVectorStore } from "@/lib/vector-store/interface";
import type { RetrievalFilters } from "@/types";

export interface RetrievalAgentOptions {
  topK?: number;
  threshold?: number;
  contextMaxTokens?: number;
  filters?: RetrievalFilters;
}

export async function runRetrievalAgent(
  query: string,
  embeddingService: IEmbeddingService,
  vectorStore: IVectorStore,
  options: RetrievalAgentOptions = {}
): Promise<string> {
  const { topK = 5, threshold = 0.65, contextMaxTokens = 2000, filters = {} } = options;

  const { chunks } = await retrieveRelevantContext(query, embeddingService, vectorStore, {
    topK,
    threshold,
    filters,
  });

  return buildContextString(chunks, contextMaxTokens);
}
