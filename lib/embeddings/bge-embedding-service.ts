/**
 * BGE embedding service — production semantic embeddings.
 * Uses Xenova/bge-small-en-v1.5 (BAAI/bge-small-en-v1.5 ONNX).
 * Dimension: 384
 */

import { pipeline } from "@huggingface/transformers";
import type { IEmbeddingService } from "./embedding-service";

const BGE_MODEL = "Xenova/bge-small-en-v1.5";
const DIMENSION = 384;
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

type ExtractorFn = (input: string | string[], options?: object) => Promise<unknown>;
let _extractor: ExtractorFn | null = null;

async function getExtractor(): Promise<ExtractorFn> {
  if (!_extractor) {
    _extractor = (await pipeline("feature-extraction", BGE_MODEL, {
      quantized: true,
    } as Record<string, unknown>)) as unknown as ExtractorFn;
  }
  return _extractor;
}

export class BgeEmbeddingService implements IEmbeddingService {
  readonly dimension = DIMENSION;

  async embed(text: string): Promise<number[]> {
    const extractor = await getExtractor();
    const input = QUERY_PREFIX + text;
    const output = await extractor(input, {
      pooling: "mean",
      normalize: true,
    });
    const data = (output as { data?: Float32Array }).data;
    return Array.from(data ?? new Float32Array(0));
  }

  /** Embed documents (no query prefix). Use for indexing. */
  async embedBatch(texts: string[]): Promise<number[][]> {
    const extractor = await getExtractor();
    const output = await extractor(texts, {
      pooling: "mean",
      normalize: true,
    });
    const dim = this.dimension;
    const result: number[][] = [];
    const data = (output as { data?: Float32Array }).data ?? new Float32Array(0);
    for (let i = 0; i < texts.length; i++) {
      result.push(Array.from(data.slice(i * dim, (i + 1) * dim)));
    }
    return result;
  }
}
