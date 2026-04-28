import type { BookManifest, BookNode } from "@/types/history-book";

export type BookReaderLang = "urdu" | "english";

export function bookContentsLabel(l: BookReaderLang): string {
  return l === "urdu" ? "فہرست" : "Contents";
}

export function bookSheetTocTitle(l: BookReaderLang): string {
  return l === "urdu" ? "فہرست مضامین" : "Table of contents";
}

export function bookPrevLabel(l: BookReaderLang): string {
  return l === "urdu" ? "پچھلا" : "Previous";
}

export function bookNextLabel(l: BookReaderLang): string {
  return l === "urdu" ? "اگلا" : "Next";
}

export function bookBackToHub(l: BookReaderLang): string {
  return l === "urdu" ? "واپس" : "Back";
}

export function manifestDisplayTitle(m: BookManifest, l: BookReaderLang): string {
  if (l === "urdu" && m.titleUrdu?.trim()) return m.titleUrdu;
  return m.title;
}

/** Primary heading for a reader node: respects toggle; falls back if one language is missing. */
export function nodePrimaryHeading(
  node: BookNode,
  l: BookReaderLang
): { text: string; dir: "rtl" | "ltr" } {
  if (l === "urdu") {
    if (node.titleUrdu?.trim()) return { text: node.titleUrdu, dir: "rtl" };
    return { text: node.title, dir: "ltr" };
  }
  if (node.title?.trim()) return { text: node.title, dir: "ltr" };
  if (node.titleUrdu?.trim()) return { text: node.titleUrdu, dir: "rtl" };
  return { text: "", dir: "ltr" };
}

/** Classical / book-style run-in (مقدمہ، فصل، خلاصۃ) above the main title. */
export function runInLabelForNode(node: BookNode, l: BookReaderLang): string | null {
  if (node.segment === "group") return null;
  if (node.segment === "front" || node.id === "intro") {
    return l === "urdu" ? "مقدمہ" : "Prologue";
  }
  if (node.segment === "summary") {
    return l === "urdu" ? "خلاصۃ" : "Summary";
  }
  if (node.segment === "timeline") {
    return l === "urdu" ? "واقعات و سوانح" : "Chronology";
  }
  if (node.segment === "section") {
    return l === "urdu" ? "فصل" : "Section";
  }
  return null;
}

export function sourceDisclaimerBody(m: BookManifest, l: BookReaderLang): string {
  if (l === "urdu" && m.sourceNoteUrdu?.trim()) return m.sourceNoteUrdu;
  if (l === "english") {
    return [
      m.sourceNote ?? "Narrative history for study; not revelation or hadith.",
      "Content in this study edition is from structured compendia; it is not Quranic revelation or hadith matn, and is not given a hadith grade.",
      "Cross-check sensitive claims with academic sources.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return "یہ مواد نثری تاریخی مطالعے کے لیے ہے؛ قرآن کی وحی یا حدیثِ متن نہیں۔ اہم دعوے علمی مآخذ سے ضرور ملائیں۔";
}

export function archiveLinkLabel(l: BookReaderLang): string {
  return l === "urdu"
    ? "حوالہ کتب: Archive.org پر نقلی نسخہ (بازیافت کی شکل)"
    : "Open facsimile on Archive.org (reference edition)";
}

export function timelineDateHint(l: BookReaderLang): string {
  return l === "urdu"
    ? "تاریخی سال عام روایت اور مطالعے کے فہم کے لیے ہیں۔"
    : "Historical dates follow common chronology in narrative works; year labels are for study only.";
}

export function tocNodeLabel(
  node: { title: string; titleUrdu?: string },
  l: BookReaderLang
): { primary: string; secondary: string | null; primaryDir: "rtl" | "ltr" } {
  if (l === "urdu") {
    const p = node.titleUrdu?.trim() || node.title;
    const s = node.titleUrdu?.trim() ? (node.title !== p ? node.title : null) : null;
    return { primary: p, secondary: s, primaryDir: node.titleUrdu?.trim() ? "rtl" : "ltr" };
  }
  const p = node.title;
  const s = node.titleUrdu?.trim() && node.titleUrdu !== p ? node.titleUrdu : null;
  return { primary: p, secondary: s, primaryDir: "ltr" };
}

export function noContentMessage(l: BookReaderLang): string {
  return l === "urdu" ? "یہ باب اِس فہرست میں ابھی مُکمل نہیں۔" : "This section is not available in the compendium yet.";
}

export function noTimelineMessage(l: BookReaderLang): string {
  return l === "urdu" ? "اِس اندراج کے لیے کوئی وقائعی سلسلہ دستیاب نہیں۔" : "No timeline for this entry.";
}

export function historyHubOpenReaderCTA(l: BookReaderLang): string {
  return l === "urdu" ? "کتاب کھولیں" : "Open book reader";
}

export function historyHubContinueReading(l: BookReaderLang): string {
  return l === "urdu" ? "پڑھنا جاری رکھیں" : "Continue reading";
}

export function historyHubFindSection(l: BookReaderLang): string {
  return l === "urdu" ? "باب تلاش کریں" : "Find a section";
}

export function historyHubBrowseFigures(l: BookReaderLang): string {
  return l === "urdu" ? "شخصیات دیکھیں" : "Browse by figure";
}

export function bookSearchPlaceholder(l: BookReaderLang): string {
  return l === "urdu" ? "عنوان سے تلاش کریں…" : "Filter by section title…";
}

export function bookSearchHint(l: BookReaderLang): string {
  return l === "urdu"
    ? "کچھ حروف لکھیں تاکہ فہرست میں باب ملیں، یا اوپر ’کتاب کھولیں‘ اور فہرست استعمال کریں۔"
    : "Type a few characters to list matching reader sections, or use Open book reader and the table of contents.";
}

export function bookSearchNoResults(l: BookReaderLang): string {
  return l === "urdu" ? "کوئی باب اِس فلٹر سے میل نہیں کھاتا۔" : "No sections match this filter.";
}

export function historyHubBlurb(l: BookReaderLang): { title: string; body: string } {
  if (l === "urdu") {
    return {
      title: "تاریخ ِ اسلام (مطالعۃ تریخ)",
      body:
        "تاریخ الخلفاء — کتب کی شکل میں پڑھنے والا ریڈر۔ یہ مادہ تاریخی ہے، قرآن یا حدیث ِ مرفوع نہیں، اور حدیث کے درجے سے پیمائش نہ کریں۔ مناسب ہو تو AI سے اسی ماڈیول کے حوالے سے مزید سمجھ لیں۔",
    };
  }
  return {
    title: "Islamic History",
    body:
      "Tareekh al-Khulafa — a book-style reader. The material is historical, not Quranic or hadith text, and is not graded like hadith. Use the AI chat for contextual answers from this module when appropriate.",
  };
}
