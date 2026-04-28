/**
 * Natural-language query expansion for Islamic RAG: language, Roman Urdu hints, synonym mapping.
 */

import { detectChatLanguage, type ChatUiLanguage } from "@/lib/chat/language";
import { isFigureOrBiographyQuery } from "@/lib/chat/figure-biography-query";

function normalizeText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** Light Roman Urdu spelling variants → canonical token for matching. */
const ROMAN_URDU_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bnamaaz\b|\bnimaz\b/gi, "namaz"],
  [/\brozaa\b|\broza\b/gi, "roza"],
  [/\bzakaat\b|\bzekat\b/gi, "zakat"],
  [/\bduwa\b|\bdowa\b/gi, "dua"],
];

/** Islamic term → English / Arabic search hooks (embedding + keyword boost). */
const ISLAMIC_SYNONYM_GROUPS: string[] = [
  "namaz salah salat prayer qiyam ruku sujood",
  "roza sawm fasting ramadan siyam",
  "zakat zakah sadaqah charity nisab",
  "hajj pilgrimage umrah kaaba tawaf",
  "quran qur'an koran revelation ayah surah",
  "hadith sunnah narration isnad matn",
];

const INTENT_EXPANSIONS: Array<{ test: RegExp; add: string }> = [
  {
    test: /\bnamaz\b|نماز|صلٰوة|صلاة|salah|salat\b|طریق|طريق|وضو|wudu/i,
    add: "prayer salah qiyam ruku sujood tashahhud wudu ablution rakat rakah sunnah hadith bukhari muslim abu dawud Prophet taught salat how to pray",
  },
  {
    test: /\bsabr\b|صبر|patience/i,
    add: "patience sabr steadfastness reward trial quran hadith",
  },
  {
    test: /\bzakat\b|زکوٰۃ|زکات|زکوة|sadaqah|صدقہ|charity/i,
    add: "zakat sadaqah charity obligation poor nisab zakah",
  },
  {
    test: /\broza\b|روزہ|صوم|fasting|sawm/i,
    add: "fasting ramadan sawm intention iftar suhoor siyam",
  },
  {
    test: /\bhajj\b|حج|pilgrimage|umrah|عمرة/i,
    add: "hajj umrah pilgrimage kaaba tawaf sa'i arafat",
  },
  {
    test: /\btauhid\b|توحید|tawheed|oneness/i,
    add: "tawheed oneness Allah rububiyyah uluhiyyah",
  },
  {
    test: /\btaqwa\b|تقوی|piety|god-conscious/i,
    add: "taqwa piety consciousness Allah",
  },
  {
    test: /\bhalal\b|حلال|haram\b|حرام/i,
    add: "halal haram lawful prohibited islamic ruling",
  },
  {
    test: /\bniyyah\b|نیّت|نیت|intentions?\b|^\s*intention\s/i,
    add: "niyyah intention niiyyat deeds actions sincerity innamal aamal ummah hadith bukhari muslim",
  },
  {
    test: /\biman\b|ایمان|faith\b/i,
    add: "faith iman belief islam",
  },
  {
    test: /\b(hadith|hadees|حدیث)\b.*\b(about|on|regarding|concerning)\b|hadiths?\s+on|about\s+hadith/i,
    add: "quran hadith sunnah matn isnad nabawi",
  },
  {
    test: /\bjannah\b|جنت|paradise|heaven/i,
    add: "paradise jannah reward akhirah",
  },
  {
    test: /\btarika\b|طریقہ|kaise\b|how to\b|steps?\b/i,
    add: "method steps explanation guide",
  },
  {
    test: /\bkya hai\b|what is\b|meaning\b|معنی/i,
    add: "meaning definition islamic concept explanation",
  },
];

const GENERIC_ISLAMIC_HOOK =
  "quran hadith sunnah islam muslim prophet revelation guidance";

/**
 * Normalize Roman Urdu-ish spelling variants for matching expansions.
 */
export function normalizeRomanUrdu(input: string): string {
  let s = normalizeText(input);
  for (const [re, rep] of ROMAN_URDU_NORMALIZATIONS) {
    s = s.replace(re, rep);
  }
  return s;
}

/**
 * Expand user input for better vector retrieval (embedding + keyword boost).
 * Original query is preserved at the start.
 */
export function expandUserQuery(input: string): string {
  const trimmed = normalizeText(input);
  if (!trimmed) return "";

  const normalized = normalizeRomanUrdu(trimmed);
  const lang = detectChatLanguage(trimmed);
  const lower = normalized.toLowerCase();
  const additions: string[] = [];

  for (const { test, add } of INTENT_EXPANSIONS) {
    if (test.test(trimmed) || test.test(normalized) || test.test(lower)) {
      additions.push(add);
    }
  }

  if (isFigureOrBiographyQuery(trimmed)) {
    /** Skip generic ibadat synonym blobs — they pull prayer hadiths into "who is X?" retrieval. */
    additions.push(
      "sahaba companion seerah sirah biography khalifah ummah quran hadith sunnah narrated"
    );
  } else {
    additions.push(...ISLAMIC_SYNONYM_GROUPS);
  }

  if (lang === "ur") {
    additions.push("urdu islamic teaching quran hadith");
  } else if (lang === "ar") {
    additions.push("arabic quran sunnah classical");
  } else {
    additions.push("english islamic explanation quran hadith");
  }

  additions.push(GENERIC_ISLAMIC_HOOK);

  const uniqueAdds = [...new Set(additions.join(" ").split(/\s+/).filter(Boolean))].join(" ");
  return `${trimmed} ${uniqueAdds}`.replace(/\s+/g, " ").trim();
}

export function getQueryLanguage(input: string): ChatUiLanguage {
  return detectChatLanguage(input);
}
