/**
 * Detect "who is this person?" style questions (Sahaba, prophets, Ahl al-Bayt) so we
 * avoid bloating the embedding with generic ibadat terms and so app hints stay on-topic.
 */

export function isFigureOrBiographyQuery(query: string): boolean {
  const q = query.trim();
  if (!q) return false;
  const lower = q.toLowerCase();

  const looksLikePersonName =
    /\b(hazrat|sahaba|sahabi|nabi|prophet|imam|umar|ut[h]?man|othman|usman|abu\s*bakr|bakar|siddiq|ali|fatim|zahra|khalif|caliph|rasool|companion|صحاب|ٱلصَّحَابَة|ahl|bait|بیت|نبی|رسول|امام|حضرت|صحابی)\b/i.test(
      lower
    );
  if (
    /\b(kon|kaun|کون|who\s+(is|was)|biography|about the life|صحاب|sahaba|sahabi|hazrat|حضرت|khalif|caliph|companion|prophet|nabi|نبی|rasool|رسول|imam|امام|ahl|bait|ٱلصَّحَابَة)\b/i.test(
      lower
    ) ||
    /کون (ہے|تھا|تھی)|تعارف|سوانح|سیرت|شخصیت/i.test(q) ||
    (/\b(tell me about|what do you know about|identify|introduce|profile)\b/i.test(lower) && looksLikePersonName)
  ) {
    // Avoid flagging a pure "how to pray" question as a figure query
    if (/\b(how to|kaise|طریق|method of|step(s)? of|namaz|نماز|salah|wudu|roza|zakat|hajj)\b/i.test(lower)) {
      if (!/\b(hazrat|صحاب|sahaba|nabi|prophet|who (is|was)|کون|kon|kaun|biography|companion)\b/i.test(lower)) {
        return false;
      }
    }
    return true;
  }
  return false;
}
