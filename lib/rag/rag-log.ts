/**
 * Structured RAG logs (enable with LOG_RAG=1 or RAG_DEBUG=1).
 */

function enabled(): boolean {
  return process.env.LOG_RAG === "1" || process.env.RAG_DEBUG === "1";
}

/** Stages for structured RAG logging (keep in sync with all `ragLog(...)` call sites). */
export type RagLogStage =
  | "retrieve.start"
  | "retrieve.embed_ok"
  | "retrieve.embed_retry"
  | "retrieve.vector_hits"
  | "retrieve.after_threshold"
  | "retrieve.threshold_relax"
  | "retrieve.ranked"
  | "retrieve.picked"
  | "retrieve.retry"
  | "context.built";

export function ragLog(stage: RagLogStage, payload: Record<string, unknown>): void {
  if (!enabled()) return;
  const line = JSON.stringify({ ts: new Date().toISOString(), stage, ...payload });
  console.log(`[rag] ${line}`);
}
