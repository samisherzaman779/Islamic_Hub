/**
 * Aggregate confidence from hybrid retrieval scores and source mix.
 */

import type { RetrievedChunk } from "@/lib/rag/retrieve";

export function computeRetrievalConfidence(chunks: RetrievedChunk[]): number {
  if (chunks.length === 0) return 0;
  const avgHybrid =
    chunks.reduce((s, c) => s + c.score, 0) / chunks.length;
  const avgVec =
    chunks.reduce((s, c) => s + c.vectorSimilarity, 0) / chunks.length;
  const coverage = Math.min(1, chunks.length / 6);
  let relSum = 0;
  for (const c of chunks) {
    if (c.payload.type === "quran") relSum += 1;
    else if (c.payload.type === "hadith") {
      const g = (c.payload.metadata as { grade?: string }).grade;
      if (g === "Sahih") relSum += 0.95;
      else if (g === "Hasan") relSum += 0.78;
      else if (g === "Daif") relSum += 0.45;
      else relSum += 0.62;
    } else if (c.payload.type === "knowledge") {
      relSum += 0.6;
    } else {
      relSum += 0.58;
    }
  }
  const reliability = relSum / chunks.length;
  const score =
    avgHybrid * 0.38 +
    avgVec * 0.22 +
    coverage * 0.15 +
    reliability * 0.25;
  return Math.max(0, Math.min(1, Number(score.toFixed(4))));
}
