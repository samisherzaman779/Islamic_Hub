/**
 * Lightweight intent routing for RAG (Quran / Hadith / Ibadat / General).
 */

export type ChatIntent = "quran" | "hadith" | "ibadat" | "knowledge" | "general" | "unknown";

/**
 * Detect coarse intent from the user query (English, Urdu script, Roman Urdu, Arabic).
 */
export function detectIntent(query: string): ChatIntent {
  const q = query.trim();
  if (!q) return "unknown";

  const lower = q.toLowerCase();

  // Ibadat — worship practices (Roman + common English)
  if (
    /\b(namaz|salah|salat|roza|sawm|zakat|hajj|haj\b|umrah|wudu|wuḍū|wudhu|fasting|prayer|how to (pray|make wudu)|method of|step(s)?\s+of)\b/i.test(
      lower
    ) ||
    /نماز|روزہ|صوم|زکوٰۃ|زکات|حج|وضو|صلاة|صوم|زكاة|حج|عمرة|طریق|طريق|وظائف|عبادت/i.test(q) ||
    /(نماز|وضو|حج|زکوۃ|روز[ےے]).{0,8}(کا|کی)\s(طریق|طَرِیق|طریقه)/i.test(q)
  ) {
    return "ibadat";
  }

  // Quran
  if (
    /\b(surah|sura|ayah|ayat|ayat|verse|verses)\b/i.test(lower) ||
    /سورة|سوره|آیة|آیہ|آیت/i.test(q)
  ) {
    return "quran";
  }

  // Hadith
  if (
    /\b(hadith|hadees|hadis|sunnah|isnad|narrat(ed|ion)|prophet said|according to the prophet|sunni|bukhari|muslim|sahih)\b/i.test(
      lower
    ) ||
    /حدیث|روایت|سنت|سنّت|حَدِيث|قال النبي|ریوایات/i.test(q)
  ) {
    return "hadith";
  }

  // Biography / who-is / Companions / Ahl al-Bayt / graph entities (not scripture lookup)
  if (
    /\b(who (is|was)|tell me about|biography|companion|sahaba|sahabi|ashab|ٱلصَّحَابَة|صحابی|صحابه)\b/i.test(
      lower
    ) ||
    /\b(kon|kaun|کون)\s+(he|hai|hain|ho|thi|the|tha|thi)\b/i.test(lower) ||
    /\b(ah[l]? al-?bayt|ahlulbayt|ahl-e-bait|بیت|اهل بیت|اهل البيت)\b/i.test(lower) ||
    /تعارف|کون تھا|کون ہے|سوانح|تاریخ/i.test(q)
  ) {
    return "knowledge";
  }

  return "general";
}
