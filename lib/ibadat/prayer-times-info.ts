/**
 * Approximate windows for the five daily prayers.
 * Exact times depend on location & calculation — use a local timetable or app.
 */

import type { FiqhSchool } from "@/lib/ibadat/fiqh";

export type PrayerTimeId = "fajr" | "zuhr" | "asr" | "maghrib" | "isha";
export interface PrayerTimeWindow {
  id: PrayerTimeId;
  nameEn: string;
  nameUr: string;
  /** When this prayer becomes valid / typical window */
  windowEn: string;
  windowUr: string;
  /** Until when it must be completed (simplified) */
  endsEn: string;
  endsUr: string;
  /** One scannable line for compact UI (default view) */
  compactEn: string;
  compactUr: string;
}

export const FIVE_PRAYER_WINDOWS: PrayerTimeWindow[] = [
  {
    id: "fajr",
    nameEn: "Fajr",
    nameUr: "فجر",
    windowEn:
      "Begins at true dawn (Fajr al-ṣādiq): when the first light spreads along the eastern horizon.",
    windowUr:
      "صادق فجر کے وقت شروع ہوتی ہے — جب افق پر صبح کی روشنی ظاہر ہو جائے۔",
    endsEn: "Until sunrise (shurooq). It is not valid to perform this prayer after the sun has fully risen.",
    endsUr:
      "طلوعِ آفتاب تک۔ سورج کے مکمل طلوع کے بعد یہ نماز کا وقت ختم ہو جاتا ہے۔",
    compactEn: "True dawn until sunrise — not valid after the sun has fully risen.",
    compactUr: "صادقِ فجر سے؛ سورج کے مکمل طلوع سے پہلے ادا کریں۔",
  },
  {
    id: "zuhr",
    nameEn: "Zuhr",
    nameUr: "ظہر",
    windowEn: "After the sun passes its zenith (zawāl) until the beginning of Asr for your location.",
    windowUr:
      "زوالِ آفتاب کے بعد سے شروع ہوتی ہے اور اس وقت تک جاری رہتی ہے جب تک عصر کا وقت نہ شروع ہو جائے۔",
    endsEn: "Until Asr begins according to your locality and calculation method.",
    endsUr:
      "جب تک آپ کے مقام و طریقے کے مطابق عصر کا وقت شروع نہ ہو جائے۔",
    compactEn: "After the sun passes its zenith until Asr begins (local time).",
    compactUr: "زوال کے بعد سے؛ آپ کے مقام پر عصر شروع ہونے تک۔",
  },
  {
    id: "asr",
    nameEn: "Asr",
    nameUr: "عصر",
    windowEn:
      "Begins when the shadow rules of your madhab are met (e.g. shadow length) and lasts until sunset.",
    windowUr:
      "اپنے فقہی طریقے کے مطابق سایے کی شرط پوری ہونے پر شروع؛ غروبِ آفتاب تک۔",
    endsEn: "Until sunset; avoid unnecessary delay when the sun is very low.",
    endsUr: "غروبِ آفتاب تک؛ آفتاب نیچے ہوتے وقت بلا ضرورت تاخیر نہ کریں۔",
    compactEn: "When the Asr shadow rule is met for your madhab; until sunset.",
    compactUr: "عصر کی شرط پوری ہوتے ہی؛ غروبِ آفتاب تک۔",
  },
  {
    id: "maghrib",
    nameEn: "Maghrib",
    nameUr: "مغرب",
    windowEn: "Immediately after sunset, when the entire solar disk has disappeared below the horizon.",
    windowUr:
      "غروبِ آفتاب کے بعد فوراً — جب سورج کا قرص مکمل غائب ہو جائے۔",
    endsEn: "Until the red twilight (shafaq) ends — then the time of Isha begins.",
    endsUr:
      "جب تک سرخ شفق باقی ہو؛ اس کے بعد عشاء کا وقت شروع ہوتا ہے۔",
    compactEn: "Immediately after sunset until the red twilight (shafaq) ends.",
    compactUr: "غروب کے بعد فوراً؛ سرخ شفق ختم ہونے تک۔",
  },
  {
    id: "isha",
    nameEn: "Isha",
    nameUr: "عشاء",
    windowEn:
      "Begins after Maghrib’s red twilight ends. In the Hanafi school, it typically lasts until true dawn (Fajr); confirm details with qualified scholars.",
    windowUr:
      "مغرب کی سرخ شفق کے ختم ہونے کے بعد۔ حنفی مذہب میں عموماً صادقِ فجر تک؛ تفصیل کے لیے اہلِ علم سے رجوع کریں۔",
    endsEn: "It is best to pray well before the last third of the night; the outer limit is before Fajr begins.",
    endsUr:
      "رات کے آخری تہائی سے پہلے ادا کرنا افضل ہے؛ آخری حد فجرِ صادق سے پہلے ہے۔",
    compactEn: "After Maghrib’s twilight ends; complete before true dawn (prefer earlier).",
    compactUr: "شفق کے بعد؛ صادقِ فجر سے پہلے (جلد ادا کرنا افضل)۔",
  },
];

/** Jaʿfarī-friendly wording (Asr / Isha emphasis differs; still confirm locally). */
export const FIVE_PRAYER_WINDOWS_JAFARI: PrayerTimeWindow[] = FIVE_PRAYER_WINDOWS.map(
  (p) => {
    if (p.id === "asr") {
      return {
        ...p,
        windowEn:
          "Often begins when an object’s shadow equals its length (first time for many locations); lasts until sunset — method varies; confirm locally.",
        windowUr:
          "عموماً جب سایہ چیز کی لمبائی کے برابر ہو (بہت سے مقامات پر پہلی دفعہ)؛ غروب تک — طریقہ مختلف ہو سکتا ہے؛ مقامی تصدیق کریں۔",
        compactEn:
          "Shadow ≈ object length (typ. first Asr) until sunset — confirm method locally.",
        compactUr:
          "سایہ عموماً لمبائی کے برابر؛ غروب تک — طریقہ مقامی تصدیق۔",
      };
    }
    if (p.id === "isha") {
      return {
        ...p,
        windowEn:
          "Begins after Maghrib’s red twilight ends. Often prayed until midnight or before Fajr; night prayer (witr) follows separate rules — confirm with your marjaʿ.",
        windowUr:
          "مغرب کی سرخ شفق کے بعد۔ عموماً نصف شب یا فجر سے پہلے؛ رات کی نماز و وتر الگ احکام — مرجع سے تصدیق کریں۔",
        compactEn: "After twilight; often until midnight / before Fajr — night salāh per marjaʿ.",
        compactUr: "شفق کے بعد؛ عموماً نصف شب/فجر سے پہلے — رات کی نماز مرجع کے مطابق۔",
      };
    }
    return p;
  }
);

export function getPrayerWindows(fiqh: FiqhSchool): PrayerTimeWindow[] {
  return fiqh === "jafari" ? FIVE_PRAYER_WINDOWS_JAFARI : FIVE_PRAYER_WINDOWS;
}

/** Short one-liner for compact UI */
export function prayerTimeOneLiner(
  id: PrayerTimeId,
  lang: "en" | "ur",
  fiqh: FiqhSchool = "hanafi"
): string {
  const list = getPrayerWindows(fiqh);
  const p = list.find((x) => x.id === id);
  if (!p) return "";
  if (lang === "ur") return p.compactUr;
  return p.compactEn;
}
