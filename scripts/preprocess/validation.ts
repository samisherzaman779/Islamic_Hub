/**
 * Metadata integrity validation for Quran and Hadith
 */

import type { HadithGrade, HadithSect, RawHadith, RawIbadat, IbadatTopic } from "../../types/schema";
import { QURAN_SURAH_COUNT, QURAN_AYAH_RANGES } from "../../types/schema";
import { stripUrduIfDuplicateOfArabic } from "@/lib/hadith/translation-sanitize";
import { extractTopics } from "./topic-extractor";
import { mergeKeywordList, normalizeLabel } from "./keyword-extractor";

const GRADES: HadithGrade[] = ["Sahih", "Hasan", "Daif", "Unknown"];

function parseGrade(g: unknown): HadithGrade {
  if (typeof g === "string" && GRADES.includes(g as HadithGrade)) {
    return g as HadithGrade;
  }
  return "Unknown";
}

function parseStringArrayField(v: unknown): string[] | undefined {
  if (Array.isArray(v)) {
    const out = v.map((x) => String(x).trim()).filter(Boolean);
    return out.length ? out : undefined;
  }
  return undefined;
}

function parseChainField(v: unknown): string[] | undefined {
  const arr = parseStringArrayField(v);
  if (arr) return arr;
  if (typeof v === "string" && v.trim()) {
    return v
      .split(/[›>→\n|]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return undefined;
}

function parseKeywordsField(v: unknown): string[] | undefined {
  if (Array.isArray(v)) {
    return v.map((x) => String(x).trim()).filter(Boolean);
  }
  if (typeof v === "string" && v.trim()) {
    return v
      .split(/[,;|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return undefined;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateRawQuranAyah(ayah: unknown): ValidationResult {
  const errors: string[] = [];

  if (!ayah || typeof ayah !== "object") {
    return { valid: false, errors: ["Invalid ayah: must be object"] };
  }

  const a = ayah as Record<string, unknown>;

  if (typeof a.surah !== "number" || a.surah < 1 || a.surah > QURAN_SURAH_COUNT) {
    errors.push(`Invalid surah: ${a.surah} (must be 1-${QURAN_SURAH_COUNT})`);
  }

  const maxAyah = QURAN_AYAH_RANGES[a.surah as number];
  if (maxAyah !== undefined && (typeof a.ayah !== "number" || a.ayah < 1 || a.ayah > maxAyah)) {
    errors.push(`Invalid ayah: ${a.ayah} for surah ${a.surah} (max ${maxAyah})`);
  } else if (typeof a.ayah !== "number" || a.ayah < 1) {
    errors.push(`Invalid ayah: ${a.ayah}`);
  }

  if (typeof a.arabic !== "string" || !a.arabic.trim()) {
    errors.push("Missing or empty arabic");
  }

  if (typeof a.urdu_translation !== "string" || !a.urdu_translation.trim()) {
    errors.push("Missing or empty urdu_translation");
  }

  if (a.tafseer !== undefined && typeof a.tafseer !== "string") {
    errors.push("tafseer must be string if present");
  }

  if (a.english_translation !== undefined && typeof a.english_translation !== "string") {
    errors.push("english_translation must be string if present");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function parsePositiveInt(v: unknown, fallback = 1): number {
  if (typeof v === "number" && !Number.isNaN(v) && v >= 1) return Math.floor(v);
  if (typeof v === "string") {
    const digits = v.match(/\d+/);
    const n = digits ? parseInt(digits[0]!, 10) : NaN;
    if (!Number.isNaN(n) && n >= 1) return n;
  }
  return fallback;
}

/**
 * Normalize alternate keys (urdu, english, hadithNumber) and defaults for sect/grade.
 * Builds keywords from text + topic; normalizes chapter / narrator / topic labels.
 */
export function normalizeRawHadithRecord(h: Record<string, unknown>): RawHadith {
  const book = parsePositiveInt(h.book ?? h.bookNumber, 1);
  const hadith_number = parsePositiveInt(h.hadith_number ?? h.hadithNumber, 1);
  const eng = h.english_translation ?? h.english;
  const sect: HadithSect = h.sect === "jafri" ? "jafri" : "sunni";
  const grade = parseGrade(h.grade);

  const chapter = h.chapter != null ? normalizeLabel(String(h.chapter)) : undefined;
  const narrator = h.narrator != null ? normalizeLabel(String(h.narrator)) : undefined;
  const topic = h.topic != null ? normalizeLabel(String(h.topic)) : undefined;
  const chain = parseChainField(h.chain);
  const explicitKeywords = parseKeywordsField(h.keywords);

  const arabic = String(h.arabic ?? "").trim();
  const urduRaw = stripUrduIfDuplicateOfArabic(
    String(h.urdu_translation ?? h.urdu ?? "").trim(),
    arabic
  );
  const engStr = eng ? String(eng).trim() : "";
  /** Avoid fake placeholder when English exists (e.g. Jafari Thaqalayn) — use empty Urdu until filled by fill-jafri-urdu-from-english.ts */
  const urdu_translation =
    urduRaw ||
    (engStr ? "" : "[Urdu translation not available]");

  let reference = String(h.reference ?? "").trim();
  if (!reference) {
    reference = `Book ${book}, Hadith ${hadith_number}`;
  }

  const topicTags = extractTopics(
    [arabic, urdu_translation, eng, topic, narrator, chapter].filter(Boolean).join(" ")
  );
  const keywords = mergeKeywordList(
    explicitKeywords,
    topic,
    [arabic, urdu_translation, eng ?? "", topic ?? "", narrator ?? ""].join(" "),
    topicTags
  );

  return {
    collection: String(h.collection ?? "").trim(),
    book,
    hadith_number,
    book_label: h.book_label ? normalizeLabel(String(h.book_label)) : undefined,
    chapter: chapter || undefined,
    narrator: narrator || undefined,
    chain,
    topic: topic || undefined,
    keywords: keywords.length > 0 ? keywords : undefined,
    arabic,
    urdu_translation,
    english_translation: eng ? String(eng).trim() : undefined,
    reference,
    sect,
    grade,
  };
}

export function validateRawHadith(hadith: unknown): ValidationResult {
  const errors: string[] = [];

  if (!hadith || typeof hadith !== "object") {
    return { valid: false, errors: ["Invalid hadith: must be object"] };
  }

  const h = hadith as Record<string, unknown>;
  const normalized = normalizeRawHadithRecord(h);

  if (!normalized.collection) {
    errors.push("Missing or empty collection");
  }
  if (normalized.book < 1) {
    errors.push(`Invalid book: ${normalized.book}`);
  }
  if (normalized.hadith_number < 1) {
    errors.push(`Invalid hadith_number: ${normalized.hadith_number}`);
  }
  if (!normalized.arabic.trim()) {
    errors.push("Missing or empty arabic");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateQuranBatch(ayahs: unknown[]): ValidationResult {
  const errors: string[] = [];
  for (let i = 0; i < ayahs.length; i++) {
    const r = validateRawQuranAyah(ayahs[i]);
    if (!r.valid) {
      errors.push(`[${i}] ${r.errors.join("; ")}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateHadithBatch(hadiths: unknown[]): ValidationResult {
  const errors: string[] = [];
  for (let i = 0; i < hadiths.length; i++) {
    const r = validateRawHadith(hadiths[i]);
    if (!r.valid) {
      errors.push(`[${i}] ${r.errors.join("; ")}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

const IBADAT_TOPICS: IbadatTopic[] = ["namaz", "dua", "kalma"];

export function parseIbadatTopic(raw: unknown): IbadatTopic | null {
  const s = String(raw ?? "").toLowerCase().trim();
  if (s === "namaz" || s === "salah" || s === "salat" || s === "prayer") return "namaz";
  if (s === "dua" || s === "duaa") return "dua";
  if (s === "kalma" || s === "kalimah") return "kalma";
  if (IBADAT_TOPICS.includes(s as IbadatTopic)) return s as IbadatTopic;
  return null;
}

export function normalizeRawIbadatRecord(h: Record<string, unknown>): RawIbadat {
  const topic = parseIbadatTopic(h.topic);
  if (!topic) {
    throw new Error(`Invalid ibadat topic: ${String(h.topic)}`);
  }
  const explicitKeywords = parseKeywordsField(h.keywords);
  const title = h.title != null ? String(h.title).trim() : undefined;
  const arabic = String(h.arabic ?? "").trim();
  const urdu = String(h.urdu ?? "").trim();
  const english = String(h.english ?? "").trim();
  const keywords = mergeKeywordList(
    explicitKeywords,
    undefined,
    [arabic, urdu, english, title ?? "", topic].join(" "),
    extractTopics([arabic, urdu, english, title, topic].filter(Boolean).join(" "))
  );
  return {
    topic,
    keywords: keywords.length > 0 ? keywords : undefined,
    title: title || undefined,
    arabic: arabic || undefined,
    urdu: urdu || undefined,
    english: english || undefined,
  };
}

export function validateRawIbadat(row: unknown): ValidationResult {
  const errors: string[] = [];
  if (!row || typeof row !== "object") {
    return { valid: false, errors: ["Invalid ibadat: must be object"] };
  }
  const h = row as Record<string, unknown>;
  const topic = parseIbadatTopic(h.topic);
  if (!topic) {
    errors.push(`Invalid topic: ${h.topic} (use namaz, dua, or kalma)`);
  }
  const arabic = String(h.arabic ?? "").trim();
  const urdu = String(h.urdu ?? "").trim();
  const english = String(h.english ?? "").trim();
  if (!arabic && !urdu && !english) {
    errors.push("At least one of arabic, urdu, or english is required");
  }
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateIbadatBatch(rows: unknown[]): ValidationResult {
  const errors: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = validateRawIbadat(rows[i]);
    if (!r.valid) {
      errors.push(`[${i}] ${r.errors.join("; ")}`);
    }
  }
  return { valid: errors.length === 0, errors };
}
