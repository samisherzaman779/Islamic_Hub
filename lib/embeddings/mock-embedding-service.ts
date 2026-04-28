/**
 * Mock embedding service — deterministic hash-based vectors for testing.
 * Replace with real model (e.g. @xenova/transformers) for production.
 */

import { createHash } from "node:crypto";
import type { IEmbeddingService } from "./embedding-service";

const DIMENSION = 384;

function deterministicVector(text: string): number[] {
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  const vector: number[] = [];
  for (let i = 0; i < DIMENSION; i++) {
    const idx = (i * 2) % 62;
    const hexPair = hash.slice(idx, idx + 2) || "00";
    vector.push((parseInt(hexPair, 16) / 255) * 2 - 1);
  }
  const norm = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

export class MockEmbeddingService implements IEmbeddingService {
  readonly dimension = DIMENSION;

  async embed(text: string): Promise<number[]> {
    return deterministicVector(text);
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((t) => this.embed(t)));
  }
}
