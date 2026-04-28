/**
 * English → Urdu for Jafari hadith body text (Groq).
 * Thaqalayn API does not ship Urdu; this fills urdu_translation offline for the app.
 */

import { chatCompletion } from "@/lib/groq/client";

export type TranslateHadithOptions = {
  /** Groq model id (default: env GROQ_TRANSLATE_MODEL or llama-3.1-8b-instant — cheaper TPD than 70b) */
  model?: string;
};

const SYSTEM = `You are a careful translator of Islamic hadith and scholarly English into Urdu (Nastaliq-friendly Unicode).
Rules:
- Output ONLY the Urdu translation, no notes or preambles.
- Preserve Arabic Quranic quotes and hadith Arabic snippets exactly as they appear in the input (do not translate Arabic inside quotation marks if the input keeps them in Arabic script).
- Keep common English names of books or translators in Latin script when the source does.
- Use respectful phrasing appropriate for religious texts.
- Do not add commentary.`;

const DEFAULT_TRANSLATE_MODEL =
  process.env.GROQ_TRANSLATE_MODEL?.trim() || "llama-3.1-8b-instant";

export async function translateHadithEnglishToUrdu(
  english: string,
  opts?: TranslateHadithOptions
): Promise<string> {
  const trimmed = english.trim();
  if (!trimmed) return "";

  const model = opts?.model?.trim() || DEFAULT_TRANSLATE_MODEL;

  const out = await chatCompletion(
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `Translate into Urdu:\n\n${trimmed}`,
      },
    ],
    {
      model,
      temperature: 0.2,
      maxTokens: 8192,
      timeoutMs: 90_000,
    }
  );

  return out.trim();
}
