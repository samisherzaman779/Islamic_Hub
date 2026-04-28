/**
 * Chat API — NLU-expanded RAG + soft relevance + grounded scholar; topic fallback when empty.
 */

import { NextRequest, NextResponse } from "next/server";
import { BgeEmbeddingService } from "@/lib/embeddings";
import { createVectorStore } from "@/lib/vector-store";
import { runIslamicChatPipeline } from "@/lib/agents/orchestrator";
import type { AnswerMode } from "@/lib/agents/scholar-agent";
import {
  detectChatLanguage,
  contextualNoDataMessage,
  apiErrorMessage,
} from "@/lib/chat/language";
import { getTopicFallbackAnswer } from "@/lib/chat/topic-fallback";

const embeddingService = new BgeEmbeddingService();
const vectorStore = createVectorStore();

function normalizeHistory(
  raw: unknown
): Array<{ role: "user" | "assistant"; content: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const role = r.role;
    const content = String(r.content ?? "").trim();
    if (!content) continue;
    if (role === "user" || role === "assistant") {
      out.push({ role, content });
    }
  }
  return out;
}

function parseAnswerMode(raw: unknown): AnswerMode {
  if (raw === "simple" || raw === "detailed" || raw === "default") return raw;
  return "default";
}

export async function POST(request: NextRequest) {
  let message = "";
  try {
    await vectorStore.load?.();
    const body = await request.json();
    message = String(body?.message ?? body?.query ?? "").trim();

    if (!message) {
      return NextResponse.json({ error: "message required" }, { status: 400 });
    }

    const lang = detectChatLanguage(message);
    const answerMode = parseAnswerMode(body?.answerMode);

    let history = normalizeHistory(body?.messages ?? body?.history ?? []);
    const last = history[history.length - 1];
    if (last?.role === "user" && last.content === message) {
      history = history.slice(0, -1);
    }

    const result = await runIslamicChatPipeline(message, embeddingService, vectorStore, {
      history,
      responseLanguage: lang,
      finalLimit: 10,
      vectorPoolSize: 112,
      retrievalThreshold: 0.4,
      preferSahih: true,
      contextMaxTokens: 2_800,
      answerMode,
    });

    if (result.kind === "no_context") {
      const fallback = getTopicFallbackAnswer(message, lang);
      if (fallback) {
        return NextResponse.json({
          answer: fallback,
          citations: [],
          sources: [],
          language: lang,
          topicFallback: true,
          lowConfidence: false,
        });
      }
      return NextResponse.json({
        answer: contextualNoDataMessage(lang, message),
        citations: [],
        sources: [],
        language: lang,
        topicFallback: false,
        lowConfidence: true,
        warning:
          lang === "ur"
            ? "⚠️ ڈیٹا بیس میں براہِ راست مماثلت نہیں ملی — عام رہنمائی دکھائی جا رہی ہے۔"
            : lang === "ar"
              ? "⚠️ لم يُعثر على تطابق مباشر في الفهرس — عرض إرشادات عامة."
              : "⚠️ No close match in the index — showing general guidance.",
      });
    }

    const { response } = result;
    return NextResponse.json({
      answer: response.answer,
      evidence: response.evidence,
      citations: response.citations ?? [],
      sources: response.sources ?? [],
      language: lang,
      confidenceScore: response.confidenceScore,
      lowConfidence: response.lowConfidence ?? response.lowConfidenceFlag ?? false,
      lowConfidenceFlag: response.lowConfidenceFlag ?? response.lowConfidence,
      warning: response.warning ?? response.warningMessage,
      warningMessage: response.warningMessage ?? response.warning,
      topicFallback: false,
    });
  } catch (err) {
    console.error("[chat]", err);
    const lang = detectChatLanguage(message);
    return NextResponse.json(
      {
        error: "Failed to process request",
        answer: apiErrorMessage(lang),
        citations: [],
        sources: [],
        language: lang,
      },
      { status: 500 }
    );
  }
}
