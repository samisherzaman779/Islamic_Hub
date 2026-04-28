/**
 * When vector retrieval returns nothing, offer a minimal structured outline
 * for well-known pillars ONLY — clearly labeled as general Islamic teaching, not database-sourced.
 */

import type { ChatUiLanguage } from "@/lib/chat/language";

const TOPIC = [
  { re: /\bnamaz\b|نماز|salah|salat|صلاة|prayer\b/i, key: "prayer" as const },
  { re: /\broza\b|روزہ|صوم|fasting|sawm|رمضان|ramadan/i, key: "fasting" as const },
  { re: /\bzakat\b|زکوٰۃ|زکات|زکوة/i, key: "zakat" as const },
  { re: /\bhajj\b|حج|umrah|عمرة|pilgrimage/i, key: "hajj" as const },
];

const COPY: Record<
  typeof TOPIC[number]["key"],
  Record<ChatUiLanguage, { title: string; body: string; disclaimer: string }>
> = {
  prayer: {
    en: {
      title: "Salah (prayer) in brief",
      body:
        "1) Intention (niyyah) for the specific prayer.\n2) Takbir al-Ihrām: face the qiblah, raise hands, say “Allāhu akbar”.\n3) Recite al-Fātihah and a sūrah or verses in each rakʿah as prescribed.\n4) Bow (rukūʿ), then rise, then prostrate (sujūd) twice per rakʿah in the usual pattern.\n5) Tashahhud and salām to end the prayer.\n\nDetails (number of rakʿahs, Witr, etc.) follow the established teachings of the Prophet’s practice — please confirm with a qualified scholar or verified hadith collections for your school of practice.",
      disclaimer:
        "This outline is based on general Islamic teaching and is not a substitute for verified verses and hadith from the app’s database. Use the search and Quran/Hadith sections for precise references.",
    },
    ur: {
      title: "نماز (صلٰوة) مختصراً",
      body:
        "۱) نیت۔ ۲) تکبیرِ احرام، قبلہ رخ، اللہ اکبر۔ ۳) ہر رکعت میں فاتحہ اور سورتھ۔ ۴) رکوع و سجود۔ ۵) تشہد و سلام۔\n\nتفصیلات کے لیے مستند حدیث و فقہ کی کتابیں دیکھیں۔",
      disclaimer:
        "یہ خلاصہ عام اسلامی تعلیمات پر مبنی ہے؛ درست حوالوں کے لیے ایپ میں قرآن و حدیث تلاش کریں۔",
    },
    ar: {
      title: "الصلاة باختصار",
      body:
        "١) النية. ٢) التكبير والقيام للقبلة. ٣) قراءة الفاتحة والسورة. ٤) الركوع والسجود. ٥) التشهد والسلام.\n\nللتفصيل راجعوا الأحاديث الصحيحة والمراجع المعتمدة.",
      disclaimer:
        "هذا ملخص عام وليس بديلاً عن النصوص المحققة في قاعدة بيانات التطبيق.",
    },
  },
  fasting: {
    en: {
      title: "Fasting (sawm) in brief",
      body:
        "Fasting in Ramadan means abstaining from food, drink, and marital relations from dawn until sunset, with intention each night or before dawn. Travel, illness, and other exemptions exist in sacred law — consult verified texts and scholars for rulings in your situation.",
      disclaimer:
        "General summary only; for exact evidence, use the app’s Quran and Hadith retrieval.",
    },
    ur: {
      title: "روزہ (صوم) مختصراً",
      body:
        "رمضان میں فجر سے غروب تک کھانے پینے اور دیگر امور سے پرہیز، نیت ضروری ہے۔ مریض و مسافر کے احکام الگ ہیں — تفصیل کے لیے مستند حوالے دیکھیں۔",
      disclaimer:
        "عام تعلیمات؛ درست حوالوں کے لیے ڈیٹابیس میں تلاش کریں۔",
    },
    ar: {
      title: "الصوم باختصار",
      body:
        "الصيام من الفجر إلى الغروب مع النية؛ للمسافر والمريض أحكام خاصة. راجعوا النصوص والفتوى المعتمدة.",
      disclaimer:
        "ملخص عام؛ للأدلة الدقيقة استخدموا قاعدة بيانات التطبيق.",
    },
  },
  zakat: {
    en: {
      title: "Zakat in brief",
      body:
        "Zakat is the obligatory yearly alms on qualifying wealth (nisāb), given to specified categories of recipients. Rates and types of wealth counted vary — learn the detailed conditions from verified hadith and fiqh references.",
      disclaimer:
        "Not a fatwa; this is a general outline. Use the app’s sources for evidence-based detail.",
    },
    ur: {
      title: "زکوٰۃ مختصراً",
      body:
        "زکوٰۃ مال پر فرض عبادت ہے؛ نصاب، شرح، اور مستحقین کی تفصیل مستند کتب و حدیث سے لیجیے۔",
      disclaimer:
        "عام معلومات؛ فتویٰ کے لیے اہل علم سے رجوع کریں اور ایپ کے حوالے دیکھیں۔",
    },
    ar: {
      title: "الزكاة باختصار",
      body:
        "الزكاة فرض في المال المشمول عند النصاب؛ تفاصيل الأصناف والنصاب من الكتب المعتمدة.",
      disclaimer:
        "معلومات عامة؛ للأدلة استخدم قاعدة البيانات.",
    },
  },
  hajj: {
    en: {
      title: "Hajj / Umrah in brief",
      body:
        "Hajj is the pilgrimage to Makkah in specified months for those able; core rites include ihram, tawaf, saʿy, standing at ʿArafah, and other pillars in order. Umrah can be performed with fewer rites. Practical detail must follow verified sunnah and guidance.",
      disclaimer:
        "Summary only; always confirm rites and sequence with authentic sources and scholars.",
    },
    ur: {
      title: "حج / عمرہ مختصراً",
      body:
        "حج مکہ مکرمہ کی مخصوص عبادات ہیں؛ احرام، طواف، سعی، عرفات وغیرہ — تفصیل سنت مطہرہ اور مستند کتب سے لیجیے۔",
      disclaimer:
        "عام تعلیمات؛ درست طریقے کے لیے حوالے تلاش کریں۔",
    },
    ar: {
      title: "الحج والعمرة باختصار",
      body:
        "الحج فريضة لمن استطاع؛ من الإحرام والطواف والسعي والوقوف بعرفة وغيرها. راجعوا السنة والمراجع.",
      disclaimer:
        "ملخص عام؛ للتفصيل راجعوا النصوص.",
    },
  },
};

export function matchTopicKey(query: string): (typeof TOPIC)[number]["key"] | null {
  for (const { re, key } of TOPIC) {
    if (re.test(query)) return key;
  }
  return null;
}

export function getTopicFallbackAnswer(query: string, lang: ChatUiLanguage): string | null {
  const key = matchTopicKey(query);
  if (!key) return null;
  const block = COPY[key][lang] ?? COPY[key].en;
  return `${block.title}\n\n${block.body}\n\n⚠️ ${block.disclaimer}`;
}
