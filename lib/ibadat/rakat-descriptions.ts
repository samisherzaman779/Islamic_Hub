/**
 * Human-readable rakat summaries for Namaz overview UI (bilingual).
 */

import type { FiqhSchool } from "@/lib/ibadat/fiqh";

export function getRakatSubtitle(
  rakatNumber: number,
  totalRakat: number,
  tashahhud: "short" | "full" | undefined,
  lang: "en" | "ur",
  fiqh: FiqhSchool = "hanafi",
  prayerId?: string
): string {
  const isFirst = rakatNumber === 1;
  const isLast = rakatNumber === totalRakat;

  if (
    fiqh === "jafari" &&
    prayerId === "fajr" &&
    rakatNumber === 2 &&
    totalRakat === 2 &&
    tashahhud === "full"
  ) {
    return lang === "ur"
      ? "آخری رکعت (فجر) — قیام میں قراءت کے بعد رکوع سے پہلے قنوت (دعا، ہاتھ اٹھا کر)، پھر رکوع، سجدے، مکمل تشہد اور سلام۔ تفصیل مرجع کے مطابق۔"
      : "Final rakat (Fajr) — after recitation in Qiyam, Qunūt (duʿā, hands raised) before rukūʿ; then rukūʿ, two sajdahs, full Tashahhud and salām. Details per your marjaʿ.";
  }

  let text: string;

  if (lang === "ur") {
    if (isFirst) {
      text =
        "پہلی رکعت — تکبیر، ثنا، تعوذ، فاتحہ اور سورہ کے ساتھ قیام، پھر رکوع اور دو سجدے۔";
    } else if (isLast && tashahhud === "full") {
      text =
        "آخری رکعت — قیام کے بعد بیٹھ کر مکمل تشہد، درود اور دعا، پھر سلام۔";
    } else if (tashahhud === "short") {
      text = "بیٹھ کر مختصر تشہد (دو رکعتوں کے درمیان)۔";
    } else if (isLast) {
      text = "آخری رکعت — تشہد اور سلام سے پہلے کا حصہ۔";
    } else {
      text =
        "درمیانی رکعت — بسم اللہ، فاتحہ اور سورہ، پھر رکوع اور سجدے۔";
    }
  } else if (isFirst) {
    text =
      "First rakat — Takbir, Thana, Taawwuz, Al-Fatiha & a Surah in Qiyam, then Ruku and two Sajdahs.";
  } else if (isLast && tashahhud === "full") {
    text =
      "Final rakat — after Qiyam, sit for full Tashahhud, Salawat & duʿā, then Salam.";
  } else if (tashahhud === "short") {
    text = "Sit for short Tashahhud (between two rakats).";
  } else if (isLast) {
    text = "Last rakat — leads into Tashahhud and Salam.";
  } else {
    text =
      "Middle rakat — Bismillah, Al-Fatiha & Surah, then Ruku and two Sajdahs.";
  }

  if (fiqh === "jafari") {
    text +=
      lang === "ur"
        ? " تفصیلی احکام (قیام میں ہاتھ وغیرہ) کے لیے مرجعِ تقلید سے رجوع کریں۔"
        : " For finer rulings (e.g. hand position), follow your marjaʿ.";
  }

  return text;
}

/** Typical pace hint (not fiqh — educational only) */
export const RAKAT_DURATION_HINT_EN =
  "~3–7 minutes per rakat at a calm pace (longer if reciting more Qur’an).";
export const RAKAT_DURATION_HINT_UR =
  "آرام سے پڑھنے پر تقریباً ۳–۷ منٹ فی رکعت (زیادہ قرآن پڑھیں تو زیادہ)۔";
