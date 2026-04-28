/**
 * Lightweight chat language detection for UI + API copy (Urdu / Arabic / English).
 */

import { detectIntent } from "./intent";

export type ChatUiLanguage = "ur" | "ar" | "en";

/**
 * Heuristic: Arabic script density + Urdu-specific letters vs Arabic.
 */
export function detectChatLanguage(text: string): ChatUiLanguage {
  const t = text.trim();
  if (!t) return "en";

  let scriptCount = 0;
  for (const ch of t) {
    const cp = ch.codePointAt(0)!;
    if (
      (cp >= 0x0600 && cp <= 0x06ff) ||
      (cp >= 0x0750 && cp <= 0x077f) ||
      (cp >= 0x08a0 && cp <= 0x08ff) ||
      (cp >= 0xfb50 && cp <= 0xfdff) ||
      (cp >= 0xfe70 && cp <= 0xfeff)
    ) {
      scriptCount++;
    }
  }
  const ratio = scriptCount / Math.max(t.length, 1);
  if (ratio > 0.28) {
    if (/[ھےڈگڑپچژںۃۂ]/.test(t) || /[ےی]/.test(t)) return "ur";
    return "ar";
  }
  return "en";
}

export function noContextMessage(lang: ChatUiLanguage): string {
  if (lang === "ur") {
    return "قرآن یا حدیث میں اس سوال سے متعلق کوئی مناسب مواد نہیں ملا۔";
  }
  if (lang === "ar") {
    return "لم أجد معلومات ذات صلة في القرآن أو الحديث.";
  }
  return "I could not find relevant information in Quran or Hadith.";
}

/** When the model returns an empty string but retrieval had chunks. */
export function modelEmptyAnswerFallback(lang: ChatUiLanguage): string {
  if (lang === "ur") {
    return "Answer:\nبنیاد پر دستیاب مواد سے مکمل جواب نہیں بن سکا۔ براہِ کرم اوپر دیے گئے حوالے دیکھیں یا سوال دوسرے الفاظ میں پوچھیں۔\n\nReferences:\n(اوپر کے حوالے دیکھیں۔)";
  }
  if (lang === "ar") {
    return "Answer:\nلم نستطع صياغة إجابة كاملة من المقتطفات المتاحة. راجع المراجع أعلاه أو أعد صياغة السؤال.\n\nReferences:\n(انظر أعلاه.)";
  }
  return "Answer:\nA full answer could not be synthesized from the available passages. Please read the references below or rephrase your question.\n\nReferences:\n(See the cited passages in context.)";
}

/** Polite limitation + next steps instead of a flat “not found”. */
export function contextualNoDataMessage(lang: ChatUiLanguage, query: string): string {
  const intent = detectIntent(query);
  const scope =
    intent === "ibadat"
      ? "ibadat and hadith guides"
      : intent === "quran"
        ? "Quran"
        : intent === "hadith"
          ? "hadith"
          : "Quran, hadith, and ibadat";
  if (lang === "ur") {
    return `Answer:\nاس وقت پلیٹ فارم کے ${scope} ڈیٹا میں اس سوال کا براہِ راست جواب نہیں ملا۔ براہِ کرم الفاظ بدلیں، مخصوص سورہ/کتاب کا نام لیں، یا قرآن/حدیث صفحے سے تلاش کریں۔\n\nReferences:\n(کوئی حوالہ دستیاب نہیں۔)`;
  }
  if (lang === "ar") {
    return `Answer:\nلم نجد في بيانات التطبيق (${scope}) إجابة مباشرة. جرّب إعادة الصياغة أو ذكر السورة/الكتاب.\n\nReferences:\n(لا يوجد.)`;
  }
  return `Answer:\nI could not find a direct reference in the available Quran or Hadith sources for this question in the app’s ${scope} data. Try rephrasing, naming a surah or book, or browsing Quran/Hadith sections.\n\nEvidence:\n(none)\n\nReferences:\n(None in the index for this query.)`;
}

export function insufficientVerifiedMessage(lang: ChatUiLanguage): string {
  if (lang === "ur") {
    return "مجھے تصدیق شدہ معلومات کافی میسر نہیں ہیں۔";
  }
  if (lang === "ar") {
    return "لا تتوفر لدي معلومات موثقة كافية للإجابة.";
  }
  return "I don't have enough verified information.";
}

export function apiErrorMessage(lang: ChatUiLanguage): string {
  if (lang === "ur") {
    return "کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔";
  }
  if (lang === "ar") {
    return "حدث خطأ. يُرجى المحاولة مرة أخرى.";
  }
  return "Something went wrong. Please try again.";
}

/** Shown when relevance filter is relaxed and chunks may be broader than ideal */
export function lowConfidenceWarning(lang: ChatUiLanguage): string {
  if (lang === "ur") {
    return "نوٹ: تلاش سے ملنے والے حوالے مکمل مطابقت پر مبنی نہیں ہو سکتے؛ جواب کو قرآن و حدیث سے ضرور ملائیں۔";
  }
  if (lang === "ar") {
    return "تنبيه: قد تكون المقاطع المسترجعة أوسع قليلاً من السؤال؛ راجع الآيات والأحاديث المذكورة.";
  }
  return "Note: Retrieved passages may be a broad match; please verify against the cited Quran and Hadith.";
}
