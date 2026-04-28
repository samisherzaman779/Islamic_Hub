/**
 * Build embedding text for vector search.
 * Includes: surah name, ayah number, Arabic, Urdu, topic hints.
 */

import { QURAN_SURAHS } from "../../lib/data/surah-names";
import { normalizeUrdu, stripZeroWidth } from "./urdu-normalize";
import { extractTopics } from "./topic-extractor";

export function buildQuranEmbeddingText(
  surah: number,
  ayah: number,
  arabic: string,
  urdu: string,
  english?: string,
  tafseer?: string,
  topics?: string[]
): string {
  const surahInfo = QURAN_SURAHS.find((s) => s.number === surah);
  const surahName = surahInfo?.transliteration ?? `Surah ${surah}`;

  const parts: string[] = [];
  parts.push(`Surah ${surahName} Ayah ${ayah}`);
  parts.push("");
  parts.push("Arabic:");
  if (arabic?.trim()) parts.push(stripZeroWidth(arabic.trim()));
  parts.push("");
  parts.push("Urdu Translation:");
  if (urdu?.trim()) parts.push(normalizeUrdu(urdu));
  parts.push("");
  parts.push("English Translation:");
  if (english?.trim()) parts.push(english.trim());
  if (tafseer?.trim()) {
    parts.push("");
    parts.push("Tafseer:");
    parts.push(normalizeUrdu(tafseer));
  }
  const topicList = topics && topics.length > 0 ? topics : extractTopics([arabic, urdu, english, tafseer].filter(Boolean).join(" "));
  if (topicList.length > 0) {
    parts.push("");
    parts.push("Topics:");
    parts.push(topicList.join(" "));
  }
  return parts.join("\n");
}

export function buildHadithEmbeddingText(
  collection: string,
  arabic: string,
  urdu: string,
  english?: string,
  topics?: string[],
  opts?: {
    sect?: string;
    grade?: string;
    bookLabel?: string;
    chapter?: string;
    narrator?: string;
    topic?: string;
    keywords?: string[];
  }
): string {
  const parts: string[] = [];
  parts.push(`Hadith ${collection}`);
  if (opts?.sect) {
    parts.push(`Sect: ${opts.sect === "jafri" ? "Jafari (Twelver Shia)" : "Sunni"}`);
  }
  if (opts?.grade) {
    parts.push(`Grade: ${opts.grade}`);
  }
  if (opts?.bookLabel) {
    parts.push(`Book: ${opts.bookLabel}`);
  }
  if (opts?.chapter) {
    parts.push(`Chapter: ${opts.chapter}`);
  }
  if (opts?.narrator) {
    parts.push(`Narrator: ${opts.narrator}`);
  }
  if (opts?.topic) {
    parts.push(`Topic: ${opts.topic}`);
  }
  if (opts?.keywords && opts.keywords.length > 0) {
    parts.push(`Keywords: ${opts.keywords.join(" ")}`);
  }
  parts.push("");
  parts.push("Arabic:");
  if (arabic?.trim()) parts.push(stripZeroWidth(arabic.trim()));
  parts.push("");
  parts.push("Urdu Translation:");
  if (urdu?.trim()) parts.push(normalizeUrdu(urdu));
  parts.push("");
  parts.push("English Translation:");
  if (english?.trim()) parts.push(english.trim());
  const topicList =
    topics && topics.length > 0
      ? topics
      : extractTopics([arabic, urdu, english, opts?.sect, opts?.grade].filter(Boolean).join(" "));
  if (topicList.length > 0) {
    parts.push("");
    parts.push("Topics:");
    parts.push(topicList.join(" "));
  }
  return parts.join("\n");
}

/** Ibadat / worship guide — Arabic + Urdu + English for embedding. */
export function buildIbadatEmbeddingText(
  topic: string,
  title: string | undefined,
  arabic: string,
  urdu: string,
  english: string,
  keywords: string[]
): string {
  const parts: string[] = [];
  parts.push(`Ibadat guide — topic: ${topic}`);
  if (title?.trim()) parts.push(`Title: ${title.trim()}`);
  if (keywords.length > 0) {
    parts.push(`Keywords: ${keywords.join(" ")}`);
  }
  parts.push("");
  parts.push("Arabic:");
  if (arabic?.trim()) parts.push(stripZeroWidth(arabic.trim()));
  parts.push("");
  parts.push("Urdu:");
  if (urdu?.trim()) parts.push(normalizeUrdu(urdu));
  parts.push("");
  parts.push("English:");
  if (english?.trim()) parts.push(english.trim());
  const topicList = extractTopics(
    [arabic, urdu, english, title, keywords.join(" ")].filter(Boolean).join(" ")
  );
  if (topicList.length > 0) {
    parts.push("");
    parts.push("Topics:");
    parts.push(topicList.join(" "));
  }
  return parts.join("\n");
}
