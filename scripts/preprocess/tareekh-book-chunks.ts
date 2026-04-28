/**
 * Tareekh al-Khulafa (structured book JSON) → EmbeddingPayload type history
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  EmbeddingPayload,
  HistoryChunkId,
  HistoryChunkMetadata,
} from "../../types/schema";
import { EMBEDDING_VERSION } from "../../types/schema";
import type { TareekhBookChapter, TareekhBookIndex, TareekhBookSection } from "../../types/tareekh-book";
import { splitBodyForRag } from "../ingest/history/utils";

const ROOT = process.cwd();
const BOOK_DIR = join(ROOT, "data", "history", "tareekh-ul-khulafa");
const INDEX_FILE = join(BOOK_DIR, "index.json");
const COLLECTION = "tareekh-ul-khulafa";
/** Canonical in-app viewer for this book */
const HREF_BOOK_VIEWER = "/history";

const ERA_BY_CHAPTER: Record<string, string> = {
  muqadima: "book-intro",
  "abu-bakr": "rashidun",
  umar: "rashidun",
  uthman: "rashidun",
  ali: "rashidun",
  umayyad: "umayyad",
  abbasid: "abbasid",
  "major-rulers": "survey",
};

const KNOWN: Set<string> = new Set([
  "summary",
  "heading",
  "subheading",
  "paragraph",
  "quote",
  "hadith_ref",
  "note",
]);

function safeSlug(s: string, i: number, j: number): string {
  const base = s
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
  return `${base || "sec"}-${i}-${j}`.replace(/-+/g, "-");
}

function makeId(chapterId: string, uniqueKey: string): HistoryChunkId {
  const a = String(chapterId).replace(/:/g, "-").slice(0, 64);
  const b = String(uniqueKey).replace(/:/g, "-").slice(0, 64);
  return `history:${COLLECTION}:${a}:${b}` as HistoryChunkId;
}

function lastContextHeading(sections: TareekhBookSection[], upTo: number): string {
  for (let i = upTo; i >= 0; i--) {
    const s = sections[i]!;
    if ((s.type === "heading" || s.type === "subheading") && s.english.trim()) {
      return s.english.trim();
    }
  }
  return "Section";
}

function extractKeywords(
  ch: TareekhBookChapter,
  chapterId: string,
  nameEn: string,
  sectionType: string,
  headCtx: string,
  sec: TareekhBookSection
): string[] {
  const u = `${sec.urdu ?? ""} ${sec.english ?? ""}`;
  const words = u
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9\p{L}]+/gu, ""))
    .filter((w) => w.length > 2)
    .slice(0, 8);
  if (sec.ref?.kind === "hadith") {
    words.push(sec.ref.collection, String(sec.ref.hadithNumber), "hadith");
  }
  if (sec.ref?.kind === "quran") {
    words.push(`surah ${sec.ref.surah}`, `ayah ${sec.ref.ayah}`, "quran");
  }
  const chapterKw = (ch.keywords ?? []).map((k) => k.trim()).filter(Boolean);
  const calKw =
    ch.caliphName != null
      ? [`${ch.caliphName.english}`, `${ch.caliphName.urdu}`].map((x) =>
          String(x)
            .toLowerCase()
            .slice(0, 48)
        )
      : [];
  const base = [
    ...chapterKw,
    ...calKw,
    chapterId,
    nameEn,
    sectionType,
    headCtx,
    "tareekh",
    "islamic history",
    ...words,
  ];
  return Array.from(new Set(base.map((x) => String(x).toLowerCase()))).filter(Boolean).slice(0, 36);
}

function buildEmbedText(
  bookTitle: string,
  chapterName: string,
  era: string,
  sectionType: string,
  sectionLabel: string,
  ur: string,
  en: string | undefined
): string {
  const parts = [
    `Islamic history — Tareekh al-Khulafa (${bookTitle})`,
    `Chapter: ${chapterName} (${era})`,
    `Section type: ${sectionType}`,
    `Context: ${sectionLabel}`,
    "",
    "Urdu:",
    ur,
  ];
  if (en?.trim()) {
    parts.push("", "English:", en.trim());
  }
  return parts.join("\n");
}

export async function buildTareekhBookHistoryChunks(): Promise<EmbeddingPayload[]> {
  let indexRaw: string;
  try {
    indexRaw = await readFile(INDEX_FILE, "utf-8");
  } catch {
    return [];
  }
  const index = JSON.parse(indexRaw) as TareekhBookIndex;
  if (!index?.chapters?.length) return [];

  const bookEn = index.title.english;
  const out: EmbeddingPayload[] = [];

  for (const ref of index.chapters) {
    const chapterId = ref.id;
    let raw: string;
    try {
      raw = await readFile(join(BOOK_DIR, `${chapterId}.json`), "utf-8");
    } catch {
      continue;
    }
    const ch = JSON.parse(raw) as TareekhBookChapter;
    if ((!ch.sections || ch.sections.length === 0) && !ch.summary) continue;

    const nameEn = ch.title.english;
    const eraResolved =
      typeof ch.era === "string" && ch.era.trim().length > 0
        ? ch.era.trim()
        : ERA_BY_CHAPTER[chapterId] ?? "history";

    const chunksFromChapterSummary = (): EmbeddingPayload[] => {
      const s = ch.summary;
      if (!s) return [];
      const ur = (s.urdu ?? "").trim();
      const en = (s.english ?? "").trim();
      if (ur.length + en.length < 12) return [];
      const id = makeId(chapterId, "chapter-summary");
      const text = buildEmbedText(
        bookEn,
        nameEn,
        eraResolved,
        "summary",
        "Chapter summary",
        ur || en,
        en || undefined
      );
      const kw = extractKeywords(ch, chapterId, nameEn, "summary", "Chapter summary", {
        id: "chapter-summary-box",
        type: "summary",
        urdu: ur,
        english: en,
      });
      const meta: HistoryChunkMetadata = {
        type: "history",
        collection: COLLECTION,
        caliphId: chapterId,
        name: nameEn,
        era: eraResolved,
        bookChapter: chapterId,
        sectionType: "summary",
        keywords: kw,
        href: HREF_BOOK_VIEWER,
        sectionTitle: "Chapter summary",
      };
      return [{ id, type: "history", embedding_version: EMBEDDING_VERSION, text, metadata: meta }];
    };

    out.push(...chunksFromChapterSummary());

    const secs = ch.sections ?? [];
    secs.forEach((sec, i) => {
      if (!KNOWN.has(sec.type)) return;
      if (sec.type === "summary") return;
      const headCtx = lastContextHeading(secs, i);
      const ur0 = (sec.urdu ?? "").trim();
      const en0 = (sec.english ?? "").trim();
      const st = sec.type;
      const kw = extractKeywords(ch, chapterId, nameEn, st, headCtx, sec);

      const makeMeta = (sectionTitle: string, extra?: Partial<HistoryChunkMetadata>): HistoryChunkMetadata => ({
        type: "history",
        collection: COLLECTION,
        caliphId: chapterId,
        name: nameEn,
        era: eraResolved,
        bookChapter: chapterId,
        sectionType: st,
        keywords: kw,
        href: HREF_BOOK_VIEWER,
        sectionTitle,
        ...extra,
      });

      if (st === "heading" || st === "subheading") {
        const id = makeId(chapterId, `h-${sec.id}`);
        const text = buildEmbedText(bookEn, nameEn, eraResolved, st, en0 || headCtx, ur0, en0 || ur0);
        if (text.replace(/\s+/g, " ").trim().length < 12) return;
        out.push({
          id,
          type: "history",
          embedding_version: EMBEDDING_VERSION,
          text,
          metadata: makeMeta(en0 || st),
        });
        return;
      }

      if (st === "hadith_ref" && sec.ref?.kind === "hadith") {
        const id = makeId(chapterId, `ref-h-${sec.id}`);
        const label = `${sec.ref.collection} #${sec.ref.hadithNumber}`;
        const text = buildEmbedText(bookEn, nameEn, eraResolved, st, label, ur0 || label, en0 || ur0);
        if (text.replace(/\s+/g, " ").trim().length > 8) {
          out.push({
            id,
            type: "history",
            embedding_version: EMBEDDING_VERSION,
            text,
            metadata: makeMeta(label),
          });
        }
      }

      const bodyBlob = [ur0, en0].filter(Boolean).join("\n\n");
      if (bodyBlob.length < 8 && st === "hadith_ref") return;
      if (bodyBlob.length < 1) return;

      const maxSplit = st === "paragraph" ? 520 : 480;
      const minSplit = st === "paragraph" ? 320 : 280;
      const parts = splitBodyForRag(bodyBlob, minSplit, maxSplit);
      const pieces = parts.length > 0 ? parts : [ur0 || en0 || bodyBlob];
      pieces.forEach((body, j) => {
        if (body.length < 8) return;
        const slug = safeSlug(headCtx, i, j) + (pieces.length > 1 ? `-p${j + 1}` : "");
        const id = makeId(chapterId, slug);
        const text = buildEmbedText(
          bookEn,
          nameEn,
          eraResolved,
          st,
          headCtx,
          body,
          en0 || undefined
        );
        out.push({
          id,
          type: "history",
          embedding_version: EMBEDDING_VERSION,
          text,
          metadata: makeMeta(headCtx),
        });
      });
    });
  }

  return out;
}
