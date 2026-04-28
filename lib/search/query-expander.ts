/**
 * Query expansion for multilingual search.
 * Expands user query (any language) into searchable keywords in Arabic, Urdu, Roman Urdu, English.
 * Enables matching when user types in one script but data is in another.
 */

import { chatCompletion } from "@/lib/groq/client";

const EXPANDER_SYSTEM = `You are a query expander for Islamic text search (Quran and Hadith). The user's query may be in Urdu (script), Roman Urdu, English, or Arabic.

Your job: Extract and output search keywords that will help find relevant Quran/Hadith passages. Output keywords in multiple forms:
- Arabic terms (e.g. صبر، صلاة)
- Urdu script (e.g. صبر، نماز، فضیلت)
- Roman Urdu / transliteration (e.g. sabr, namaz, fazilat)
- English equivalents (e.g. patience, prayer, excellence)

Rules:
1. Include the user's exact words plus their equivalents in other languages.
2. Keep keywords short (1-3 words each). No long phrases.
3. Output ONLY a JSON array of strings. No other text.
4. Deduplicate. Typically 8-20 keywords for broad coverage.
5. For religious terms, include common variants (e.g. namaz/salat/صلاة).

Example input: "صبر کی فضیلت"
Example output: ["صبر","فضیلت","sabr","fazilat","patience","excellence","صابرين","صبر"]

Example input: "namaz ky bare mein"
Example output: ["namaz","نماز","صلاة","prayer","صلوٰة","salah"]`;

/**
 * Expand query to multilingual keywords using LLM.
 * Returns keywords to search for in chunk text.
 * On failure or missing API key, falls back to simple word split.
 */
export async function expandQueryForSearch(query: string): Promise<string[]> {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  try {
    const raw = await chatCompletion(
      [
        { role: "system", content: EXPANDER_SYSTEM },
        {
          role: "user",
          content: `Expand this search query into multilingual keywords:\n"${trimmed}"\n\nReturn JSON array only.`,
        },
      ],
      { temperature: 0.2, maxTokens: 256, timeoutMs: 10_000 }
    );

    const jsonMatch = raw.trim().match(/\[[\s\S]*\]/);
    const jsonStr = jsonMatch ? jsonMatch[0] : raw.trim();
    const arr = JSON.parse(jsonStr) as unknown;

    if (!Array.isArray(arr)) return fallbackKeywords(trimmed);

    const keywords = arr
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((s) => s.trim())
      .filter((s, i, a) => a.indexOf(s) === i); // dedupe

    return keywords.length > 0 ? keywords : fallbackKeywords(trimmed);
  } catch {
    return fallbackKeywords(trimmed);
  }
}

/**
 * Fallback when LLM is unavailable: use query words + common Roman Urdu mappings.
 */
function fallbackKeywords(query: string): string[] {
  const words = query
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const w of words) {
    if (!seen.has(w)) {
      seen.add(w);
      result.push(w);
    }
    // Add common Roman Urdu → Urdu/Arabic mappings for known terms
    const lower = w.toLowerCase();
    const mapped = ROMAN_URDU_MAP[lower];
    if (mapped && !seen.has(mapped)) {
      seen.add(mapped);
      result.push(mapped);
    }
  }

  return result.length > 0 ? result : [query];
}

/** Common Roman Urdu / English → Arabic/Urdu mappings for Islamic terms */
const ROMAN_URDU_MAP: Record<string, string> = {
  sabr: "صبر",
  namaz: "نماز",
  salat: "صلاة",
  salah: "صلاة",
  prayer: "صلاة",
  patience: "صبر",
  fazilat: "فضیلت",
  excellence: "فضیلت",
  talaq: "طلاق",
  divorce: "طلاق",
  zakat: "زکوة",
  charity: "صدقہ",
  sadaqah: "صدقہ",
  sadaqa: "صدقة",
  infaq: "انفاق",
  hajj: "حج",
  roza: "روزہ",
  fasting: "صوم",
  sawm: "صوم",
  quran: "قرآن",
  hadith: "حدیث",
  sunnah: "سنہ",
  allah: "اللہ",
  rasool: "رسول",
  nabi: "نبی",
  iman: "ایمان",
  faith: "ایمان",
  rizq: "رزق",
  shukr: "شکر",
  gratitude: "شکر",
};
