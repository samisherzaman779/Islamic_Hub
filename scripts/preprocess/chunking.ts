/**
 * Ayah-level and Hadith-safe chunking strategy
 * Quran: 1 ayah = 1 chunk
 * Hadith: 1 hadith = 1 chunk
 */

import type {
  RawQuranAyah,
  RawHadith,
  RawIbadat,
  EmbeddingPayload,
  QuranChunkMetadata,
  HadithChunkMetadata,
  IbadatChunkMetadata,
} from "../../types/schema";
import { EMBEDDING_VERSION } from "../../types/schema";
import { createQuranChunkId, createHadithChunkId, createIbadatChunkId } from "./chunk-id";
import {
  buildQuranEmbeddingText,
  buildHadithEmbeddingText,
  buildIbadatEmbeddingText,
} from "./embedding-text";
import { normalizeUrdu } from "./urdu-normalize";
import { extractTopics } from "./topic-extractor";

/**
 * Quran: 1 ayah = 1 chunk.
 * ID format: quran:{surah}:{ayah}
 */
export function chunkQuranAyahSafe(ayahs: RawQuranAyah[]): EmbeddingPayload[] {
  return ayahs.map((ayah) => {
    const topics = extractTopics([ayah.arabic, ayah.urdu_translation, ayah.english_translation, ayah.tafseer].filter(Boolean).join(" "));
    const text = buildQuranEmbeddingText(
      ayah.surah,
      ayah.ayah,
      ayah.arabic,
      ayah.urdu_translation,
      ayah.english_translation,
      ayah.tafseer,
      topics
    );

    const metadata: QuranChunkMetadata = {
      type: "quran",
      surah: ayah.surah,
      ayah: ayah.ayah,
      arabic: ayah.arabic,
      urdu_translation: normalizeUrdu(ayah.urdu_translation),
      english_translation: ayah.english_translation,
      tafseer: ayah.tafseer,
      topics: topics.length > 0 ? topics : undefined,
    };

    const id = createQuranChunkId(ayah.surah, ayah.ayah);

    return { id, text, metadata, type: "quran", embedding_version: EMBEDDING_VERSION };
  });
}

/**
 * Hadith-safe: 1 hadith = 1 chunk.
 */
export function chunkHadithSafe(hadiths: RawHadith[]): EmbeddingPayload[] {
  return hadiths.map((h) => {
    const sect = h.sect ?? "sunni";
    const grade = h.grade ?? "Unknown";
    const topicTags = extractTopics(
      [h.arabic, h.urdu_translation, h.english_translation, h.topic, h.narrator, h.chapter, sect, grade]
        .filter(Boolean)
        .join(" ")
    );
    const topicPhrases = h.topic
      ? h.topic
          .split(/[,;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const combinedTopics = [...new Set([...topicTags, ...topicPhrases])];
    const text = buildHadithEmbeddingText(
      h.collection,
      h.arabic,
      h.urdu_translation,
      h.english_translation,
      combinedTopics.length > 0 ? combinedTopics : topicTags,
      {
        sect,
        grade,
        bookLabel: h.book_label,
        chapter: h.chapter,
        narrator: h.narrator,
        topic: h.topic,
        keywords: h.keywords,
      }
    );
    const id = createHadithChunkId(h.collection, h.book, h.hadith_number, text);
    const metadata: HadithChunkMetadata = {
      type: "hadith",
      collection: h.collection,
      book: h.book,
      hadith_number: h.hadith_number,
      book_label: h.book_label,
      chapter: h.chapter,
      narrator: h.narrator,
      chain: h.chain,
      topic: h.topic,
      keywords: h.keywords,
      arabic: h.arabic,
      urdu_translation: normalizeUrdu(h.urdu_translation),
      english_translation: h.english_translation?.trim() || undefined,
      reference: h.reference,
      sect,
      grade,
      topics: combinedTopics.length > 0 ? combinedTopics : topicTags.length > 0 ? topicTags : undefined,
    };
    return { id, text, metadata, type: "hadith", embedding_version: EMBEDDING_VERSION };
  });
}

function slugForIbadatEntry(title: string | undefined, index: number): string {
  const t = (title ?? "").trim();
  if (!t) return `entry-${index}`;
  return t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36) || `entry-${index}`;
}

/**
 * Ibadat: one JSON object = one chunk (worship / practice guides from platform data).
 */
export function chunkIbadatSafe(items: RawIbadat[]): EmbeddingPayload[] {
  return items.map((item, index) => {
    const topic = item.topic;
    const title = item.title?.trim() || undefined;
    const arabic = String(item.arabic ?? "").trim();
    const urdu = String(item.urdu ?? "").trim();
    const english = String(item.english ?? "").trim();
    const keywords = (item.keywords ?? []).map((k) => String(k).trim()).filter(Boolean);
    const text = buildIbadatEmbeddingText(topic, title, arabic, urdu, english, keywords);
    const slug = slugForIbadatEntry(title, index);
    const id = createIbadatChunkId(topic, slug, text);
    const topicTags = extractTopics([arabic, urdu, english, title, topic, keywords.join(" ")].join(" "));
    const metadata: IbadatChunkMetadata = {
      type: "ibadat",
      topic,
      keywords: keywords.length > 0 ? keywords : undefined,
      title,
      arabic: arabic || undefined,
      urdu: urdu || undefined,
      english: english || undefined,
      topics: topicTags.length > 0 ? topicTags : undefined,
    };
    return { id, text, metadata, type: "ibadat", embedding_version: EMBEDDING_VERSION };
  });
}
