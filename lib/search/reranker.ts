/**
 * Reranking layer — cross-encoder for relevance scoring.
 * Uses Xenova/ms-marco-MiniLM-L-6-v2 (cross-encoder/ms-marco-MiniLM-L-6-v2 ONNX).
 * Flow: vectorSearch(top 100) → rerank(query, results) → top 10
 */

import {
  AutoTokenizer,
  AutoModelForSequenceClassification,
} from "@huggingface/transformers";
import type { EmbeddingPayload } from "@/types/schema";

const RERANKER_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2";
const MAX_PASSAGE_LEN = 512;
const BATCH_SIZE = 16;

let _model: Awaited<ReturnType<typeof AutoModelForSequenceClassification.from_pretrained>> | null = null;
let _tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>> | null = null;

async function getModel() {
  if (!_model) {
    _model = await AutoModelForSequenceClassification.from_pretrained(RERANKER_MODEL, {
      quantized: true,
    } as Record<string, unknown>);
  }
  return _model;
}

async function getTokenizer() {
  if (!_tokenizer) {
    _tokenizer = await AutoTokenizer.from_pretrained(RERANKER_MODEL);
  }
  return _tokenizer;
}

function truncate(text: string, maxChars: number = MAX_PASSAGE_LEN * 4): string {
  if (!text || text.length <= maxChars) return text;
  return text.slice(0, maxChars).trim() + "...";
}

export interface RerankCandidate {
  payload: EmbeddingPayload;
  score: number;
}

/**
 * Rerank candidates using cross-encoder.
 * Returns top N by relevance score.
 */
export async function rerank(
  query: string,
  candidates: RerankCandidate[],
  topK: number = 10
): Promise<RerankCandidate[]> {
  if (candidates.length === 0) return [];
  if (candidates.length <= topK) return candidates;

  const model = await getModel();
  const tokenizer = await getTokenizer();

  const allScores: number[] = [];
  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const batch = candidates.slice(i, i + BATCH_SIZE);
    const queries = batch.map(() => query);
    const passages = batch.map((c) => truncate(c.payload.text));

    const features = tokenizer(queries, {
      text_pair: passages,
      padding: true,
      truncation: true,
      max_length: 512,
    });

    const output = await model(features);
    const logits = (output as { logits?: { data: Float32Array } }).logits ?? output;
    const data = (logits as { data?: Float32Array }).data;
    const scores = data instanceof Float32Array ? data : new Float32Array(0);

    for (let j = 0; j < batch.length; j++) {
      allScores.push(scores[j * 2] ?? 0);
    }
  }

  const scored = candidates.map((c, i) => ({
    payload: c.payload,
    score: allScores[i] ?? 0,
  }));

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
