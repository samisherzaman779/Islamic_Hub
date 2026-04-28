/**
 * Query normalization for hybrid search.
 * - Lowercase
 * - Remove punctuation
 * - Expand Islamic terms to multilingual tokens
 */

const ISLAMIC_TERM_DICT: Record<string, string[]> = {
  charity: ["charity", "sadaqah", "صدقہ", "زکوٰۃ", "zakat", "صدقة", "انفاق", "infaq", "alms", "giving"],
  patience: ["patience", "sabr", "صبر", "صابرين", "perseverance", "endurance"],
  prayer: ["prayer", "salah", "نماز", "صلاة", "namaz", "salat", "صلوٰة", "صلات", "worship", "salah"],
  fasting: ["fasting", "roza", "صوم", "sawm", "روزہ", "fast", "ramadan"],
  zakat: ["zakat", "زکوة", "زکوٰۃ", "charity", "صدقہ", "alms", "purification"],
  hajj: ["hajj", "حج", "pilgrimage", "mecca"],
  divorce: ["divorce", "talaq", "طلاق", "separation"],
  faith: ["faith", "iman", "ایمان", "belief", "trust"],
  gratitude: ["gratitude", "shukr", "شکر", "thanks", "thankfulness"],
  excellence: ["excellence", "fazilat", "فضیلت", "virtue", "merit"],
  namaz: ["namaz", "نماز", "صلاة", "prayer", "salah", "صلوٰة", "worship"],
  sabr: ["sabr", "صبر", "patience", "perseverance"],
  sadaqah: ["sadaqah", "صدقہ", "charity", "صدقة", "voluntary", "alms"],
  hadith: ["hadith", "حدیث", "حديث", "sunnah", "سنہ", "prophet", "tradition"],
  sunnah: ["sunnah", "سنہ", "hadith", "حدیث", "tradition", "practice"],
  mercy: ["mercy", "رحمت", "رحمة", "compassion", "forgiveness"],
  forgiveness: ["forgiveness", "مغفرت", "forgive", "pardon"],
};

/**
 * Normalize query: lowercase, remove punctuation, expand Islamic terms.
 * Returns expanded query tokens for keyword matching.
 */
export function normalizeQuery(query: string): string[] {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  const lower = trimmed.toLowerCase();
  const noPunct = lower.replace(/[^\w\u0600-\u06FF\s]/gu, " ").replace(/\s+/g, " ");
  const words = noPunct.split(/\s+/).filter((w) => w.length >= 2);

  const seen = new Set<string>();
  const tokens: string[] = [];

  for (const w of words) {
    if (!seen.has(w)) {
      seen.add(w);
      tokens.push(w);
    }
    const expanded = ISLAMIC_TERM_DICT[w];
    if (expanded) {
      for (const t of expanded) {
        if (!seen.has(t)) {
          seen.add(t);
          tokens.push(t);
        }
      }
    }
  }

  return tokens.length > 0 ? tokens : [trimmed];
}

/**
 * Short UI labels (e.g. "Prayer", "Faith") embed poorly alone; expand synonyms for the **vector** step
 * so hadith/Quran chunks match thematically. Keyword scoring already uses {@link normalizeQuery}.
 */
export function buildVectorQueryText(label: string): string {
  const trimmed = label?.trim() ?? "";
  if (trimmed.length < 2) return trimmed;
  const tokens = normalizeQuery(trimmed);
  if (tokens.length === 0) return trimmed;
  const joined = [...new Set(tokens)].join(" ").trim();
  return (joined.length > trimmed.length ? joined : trimmed).slice(0, 4000);
}
