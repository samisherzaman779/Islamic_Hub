/**
 * ScholarAgent — Groq API: natural teacher tone, strict grounding on provided context only.
 */

import { chatCompletion, type ChatMessage } from "@/lib/groq/client";
import type { ScholarResponse, ChatCitation, ChatSource } from "@/types/chat";

export type AnswerMode = "default" | "simple" | "detailed";

function baseSystemPrompt(answerMode: AnswerMode, lowConfidence: boolean): string {
  const tone =
    answerMode === "simple"
      ? "Use very simple words and short sentences. Assume a beginner."
      : answerMode === "detailed"
        ? "Give a fuller explanation with structure (steps or bullet points) when it helps, still only from context."
        : "Match the question: short questions → concise answers; deep questions → clearer step-by-step teaching.";

  const conf = lowConfidence
    ? "The retrieved passages may be a broad semantic match — still build the best grounded answer you can from them, and say briefly if a point is only loosely supported."
    : "The passages were filtered for relevance — use them confidently when they support the answer.";

  return `You are a warm, knowledgeable Islamic teacher AI.

STRICT GROUNDING:
- Use ONLY the provided context below. Do not invent Quran ayahs, hadith matn, or narrators. Do not cite surah/ayah or collection/book/hadith numbers unless they appear in the context headers or body.
- Context may include "knowledge" blocks: site reference bios, entity summaries, and graph nodes (NOT direct Quran or hadith text). Cite them as type "knowledge" with the reference line from the header; do not present them as Quranic or hadith matn.
- Context may include **history** blocks (Tareekh al-Khulafa / caliphal narrative material). This is **historical** content, not revelation and **not** hadith. Cite with type "history" and the reference from the header. **Never** assign hadith grades (Sahih/Hasan/Daif) to history. **Do not** treat history as hadith. When the answer leans on history passages, the substantive explanation should be framed in line with: according to historical sources (or equivalent in the user's response language) — and still ground every point in the cited history lines.
- The context may start with an [Source app|knowledge|...] block: these are real paths on this website (e.g. /ibadat/namaz for the step-by-step prayer guide with visuals). When the question is about how to pray, wudu, or other worship practice, add one short sentence in the answer pointing the user to the relevant page, and a "knowledge" source/citation for that path (e.g. ref "app — /ibadat/namaz").
- If the context includes **matched on-site profile pages** (Sahaba / Ahl al-Bayt / /entity/…), the user is asking about a person: include at least one "knowledge" citation whose "ref" field contains the exact path string from that block (example format: "Sahaba — Uthman ibn Affan | /sahaba/uthman-ibn-affan"), and one sentence in the answer inviting them to open that profile, **in addition to** any Quran/hadith citations from the scripture blocks below. Do not invent profile paths not shown in the context.
- For person/biography questions, **do not** add Ibadat or /ibadat/… "knowledge" or "ibadat" citations (e.g. prayer guides) unless the user explicitly asked about prayer, wudu, fasting, or similar worship *how-to*.
- If the context includes both Qur'an and hadith, and the question is about **how to** perform an act of worship, prefer citing hadith that describe the action when present; do not only cite general Qur'anic exhortations about prayer if the context also includes relevant hadith.
- If the **verified context is empty** (no [Source] blocks) or no passage is even loosely on-topic, respond with exactly (in the user's response language): "I could not find a direct reference in the available Quran, Hadith, or relevant history excerpts." and empty citations/sources.
- If the context **does** include ayahs or hadith on the same theme (e.g. niyyah/intentions, rewards of deeds, patience), answer from that material and always cite; do not refuse merely because the wording differs from the user’s question.
- Sound natural — not robotic. ${tone}
- ${conf}
- When the context includes [Source|hadith|...] blocks, use them: quote or paraphrase from those narrations and add hadith to citations and sources, not only Qur'an ayahs. If the answer draws on a hadith block at all, include at least one hadith entry in "sources" and "citations" (same ref as the header).
- Prefer Sahih hadith when several appear. For hadith citations include collection name, book number, and hadith number when present in context. For Quran include surah and ayah.
- Never fabricate sources.

Structure:
- "evidence": 1–3 short sentences summarizing WHICH lines from the context support the answer (not new facts).
- "answer": teaching-style explanation with sections Answer / Evidence / Sources as plain text inside the string is OK, OR keep answer as one field and rely on evidence separately.

Response format: ONLY valid JSON. No markdown fences.

{
  "answer": "<response language>",
  "evidence": "<brief grounding summary from context only>",
  "sources": [ { "type": "quran", "ref": "surah:ayah e.g. 2:255" }, { "type": "hadith", "ref": "Collection Book N Hadith M" }, { "type": "ibadat", "ref": "topic — title" }, { "type": "knowledge", "ref": "category — title" }, { "type": "history", "ref": "History [collection] — name (era) — section" } ],
  "citations": [
    { "type": "quran", "ref": "2:255", "arabic": "...", "urdu_translation": "...", "english_translation": "..." },
    { "type": "hadith", "ref": "...", "arabic": "...", "urdu_translation": "...", "english_translation": "..." },
    { "type": "knowledge", "ref": "sahaba — Name (id)", "urdu_translation": "optional excerpt" },
    { "type": "history", "ref": "History [tareekh-ul-khulafa] — Umar (rashidun)", "english_translation": "optional excerpt" }
  ]
}`;
}

function responseLanguageInstruction(lang: "ur" | "ar" | "en"): string {
  if (lang === "ur") {
    return "\n\n**Response language:** Entire \"answer\" field in Urdu (اردو).";
  }
  if (lang === "ar") {
    return "\n\n**Response language:** Entire \"answer\" field in Arabic (العربية).";
  }
  return "\n\n**Response language:** Entire \"answer\" field in English.";
}

function buildUserPrompt(
  query: string,
  context: string,
  answerMode: AnswerMode,
  lowConfidence: boolean
): string {
  const modeHint =
    answerMode === "simple"
      ? "\n(User asked for a simple explanation — keep the answer easy.)"
      : answerMode === "detailed"
        ? "\n(User asked for more detail — expand with structure, still only from context.)"
        : "";

  const lc = lowConfidence
    ? "\n(Relevance matching was broad — tie every claim to a cited line in context.)"
    : "";

  return `**User question:** ${query}${modeHint}${lc}

**Verified context (your ONLY source for facts and quotes):**
${context || "(No context)"}

Respond with JSON only: answer, evidence, sources, citations.`;
}

function deriveSourcesFromCitations(citations: ChatCitation[]): ChatSource[] {
  return citations.map((c) => ({ type: c.type, ref: c.ref }));
}

function parseSources(raw: unknown): ChatSource[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatSource[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const type = o.type;
    if (type !== "quran" && type !== "hadith" && type !== "ibadat" && type !== "knowledge" && type !== "history")
      continue;
    const ref = String(o.ref ?? "").trim();
    if (ref) out.push({ type, ref });
  }
  return out;
}

function parseJsonResponse(raw: string): ScholarResponse {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  const jsonStr = jsonMatch ? jsonMatch[0] : trimmed;

  const parsed = JSON.parse(jsonStr) as unknown;
  if (!parsed || typeof parsed !== "object" || !("answer" in parsed)) {
    throw new Error("Invalid JSON: missing answer");
  }

  const obj = parsed as Record<string, unknown>;
  const answer = String(obj.answer ?? "");
  const rawCitations = obj.citations;
  const citations = Array.isArray(rawCitations)
    ? (rawCitations
        .map((c): ChatCitation | null => {
          if (!c || typeof c !== "object") return null;
          const o = c as Record<string, unknown>;
          const type = o.type;
          if (
            type !== "quran" &&
            type !== "hadith" &&
            type !== "ibadat" &&
            type !== "knowledge" &&
            type !== "history"
          )
            return null;
          const ref = String(o.ref ?? "");
          const arabic = o.arabic != null ? String(o.arabic) : undefined;
          const urdu_translation = o.urdu_translation != null ? String(o.urdu_translation) : undefined;
          const english_translation = o.english_translation != null ? String(o.english_translation) : undefined;
          return { type, ref, arabic, urdu_translation, english_translation };
        })
        .filter((c): c is ChatCitation => c != null))
    : [];

  let sources = parseSources(obj.sources);
  if (sources.length === 0 && citations.length > 0) {
    sources = deriveSourcesFromCitations(citations);
  }

  const evidence =
    obj.evidence != null ? String(obj.evidence).trim() : undefined;

  return {
    answer: answer || "",
    evidence: evidence || undefined,
    citations,
    sources,
  };
}

export interface ScholarAgentOptions {
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface ScholarAgentRunOptions extends ScholarAgentOptions {
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  responseLanguage?: "ur" | "ar" | "en";
  answerMode?: AnswerMode;
  lowConfidence?: boolean;
}

const MAX_JSON_RETRIES = 1;
const MAX_HISTORY_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 3500;

export async function runScholarAgent(
  query: string,
  context: string,
  options: ScholarAgentRunOptions = {}
): Promise<ScholarResponse> {
  if (!context || !context.trim()) {
    return {
      answer:
        "I could not find a direct reference in the available Quran, Hadith, or relevant history sources.",
      evidence: "",
      citations: [],
      sources: [],
    };
  }

  const lang = options.responseLanguage ?? "en";
  const answerMode = options.answerMode ?? "default";
  const lowConfidence = options.lowConfidence ?? false;

  const systemContent =
    baseSystemPrompt(answerMode, lowConfidence) + responseLanguageInstruction(lang);

  const messages: ChatMessage[] = [{ role: "system", content: systemContent }];

  const history = options.history ?? [];
  for (const h of history.slice(-MAX_HISTORY_MESSAGES)) {
    if (h.role !== "user" && h.role !== "assistant") continue;
    const text = h.content.slice(0, MAX_MESSAGE_CHARS);
    if (!text.trim()) continue;
    messages.push({ role: h.role, content: text });
  }

  messages.push({
    role: "user",
    content: buildUserPrompt(query, context, answerMode, lowConfidence),
  });

  let lastRaw = "";

  for (let attempt = 0; attempt <= MAX_JSON_RETRIES; attempt++) {
    try {
      const raw = await chatCompletion(messages, {
        temperature: options.temperature ?? 0.35,
        maxTokens: options.maxTokens ?? 2048,
        timeoutMs: options.timeoutMs ?? 60_000,
      });
      lastRaw = raw;

      return parseJsonResponse(raw);
    } catch {
      if (attempt < MAX_JSON_RETRIES && lastRaw) {
        messages.push({ role: "assistant", content: lastRaw });
        messages.push({
          role: "user",
          content:
            "Return ONLY valid JSON with answer, evidence, sources, citations. No markdown.",
        });
      } else {
        return {
          answer: "",
          citations: [],
          sources: [],
        };
      }
    }
  }

  return { answer: "", citations: [], sources: [] };
}
