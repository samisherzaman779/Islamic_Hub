/**
 * Topic extraction for embedding metadata.
 * Matches text against Islamic term dictionary to assign topics.
 */

const TOPIC_KEYWORDS: Record<string, string[]> = {
  charity: ["charity", "sadaqah", "صدقہ", "زکوٰۃ", "zakat", "صدقة", "انفاق", "infaq", "صدقہ"],
  patience: ["patience", "sabr", "صبر", "صابرين"],
  prayer: ["prayer", "salah", "نماز", "صلاة", "namaz", "salat", "صلوٰة"],
  fasting: ["fasting", "roza", "صوم", "sawm", "روزہ"],
  spending: ["spending", "spend", "انفاق", "infaq", "خرچ"],
  wealth: ["wealth", "مال", "wealthy", "rich", "اموال"],
  hajj: ["hajj", "حج"],
  divorce: ["divorce", "talaq", "طلاق"],
  faith: ["faith", "iman", "ایمان"],
  gratitude: ["gratitude", "shukr", "شکر"],
  excellence: ["excellence", "fazilat", "فضیلت"],
};

/**
 * Extract topics from combined text (Arabic + Urdu + tafseer).
 * Returns canonical topic names that appear in the text.
 */
export function extractTopics(text: string): string[] {
  if (!text || typeof text !== "string") return [];
  const lower = text.toLowerCase().replace(/\s+/g, " ");
  const topics: string[] = [];
  const seen = new Set<string>();

  for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
    if (seen.has(topic)) continue;
    for (const kw of keywords) {
      if (lower.includes(kw.toLowerCase()) || lower.includes(kw)) {
        seen.add(topic);
        topics.push(topic);
        break;
      }
    }
  }

  return topics;
}
