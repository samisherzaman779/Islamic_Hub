/**
 * Shared Thaqalayn (Jafari) hadith ingestion: API-first, optional HTML fallback.
 * Output matches preprocess expectations (english / urdu / arabic / collection / sect).
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { extractLatinKeywords } from "../../preprocess/keyword-extractor";

const ROOT = process.cwd();
export const OUT_DIR = join(ROOT, "data", "raw", "hadith-jafri");

const THAQALAYN = "https://thaqalayn.net";
export const THAQALAYN_API = "https://www.thaqalayn-api.net/api/v2";

const UA =
  "Mozilla/5.0 (compatible; QurHadithIngest/1.0; +https://thaqalayn.net; educational index)";

/** CLI-facing collection keys + output filenames */
export type JafriCollectionSlug =
  | "al-kafi"
  | "al-faqih"
  | "tahdhib"
  | "istibsar"
  | "al-amali-mufid"
  | "al-amali-saduq"
  | "al-khisal"
  | "al-tawhid"
  | "maani-al-akhbar"
  | "thawab-al-amal"
  | "uyoon-al-rida"
  | "nahj-al-balagha";

export const BOOK_CONFIG: Record<
  JafriCollectionSlug,
  {
    apiPrefix: string;
    /** Human-readable prefix for `reference` field */
    referenceLabel: string;
    volumes: number;
    output: string;
    /** Primary: regex against API `bookId` */
    bookIdPattern: string;
    /** Extra regexes if Thaqalayn changes spelling (e.g. Tahdib vs Tahdhib) */
    bookIdPatternsExtra?: string[];
    /** If regex matches nothing, try BookName / englishName substring (any) */
    bookNameFallback?: string[];
    /** Keep only API volumes with volume number <= maxVolume (e.g. Faqih print = 4) */
    maxVolume?: number;
    /** When API returns no books: optional thaqalayn.net /book/{id} page IDs for HTML crawl */
    htmlBookPageIds?: number[];
    /**
     * Exact `bookId` strings from /api/v2/allbooks (when Thaqalayn uses names we cannot regex).
     * If set and any match, those rows are used.
     */
    explicitApiBookIds?: string[];
    /**
     * If true: when no API books match and no htmlBookPageIds, write `[]` and exit 0 (keeps npm chains running).
     * Used for works not yet in the public API catalog.
     */
    allowEmptyWhenNoApiMatch?: boolean;
  }
> = {
  "al-kafi": {
    apiPrefix: "Al-Kafi",
    referenceLabel: "Al-Kāfī",
    volumes: 8,
    output: "al-kafi.json",
    bookIdPattern: "^Al-Kafi-Volume-\\d+-Kulayni$",
  },
  "al-faqih": {
    apiPrefix: "Man-La-Yahduruh-al-Faqih",
    referenceLabel: "Man Lā Yahḍuruh al-Faqīh",
    volumes: 4,
    output: "al-faqih.json",
    bookIdPattern: "^Man-La-Yahduruh-al-Faqih-Volume-\\d+-Saduq$",
    maxVolume: 4,
  },
  tahdhib: {
    apiPrefix: "Tahdhib-Al-Ahkam",
    referenceLabel: "Tahdhīb al-Aḥkām",
    volumes: 10,
    output: "tahdhib.json",
    bookIdPattern: "^Tahdhib-Al-Ahkam-Volume-\\d+-Tusi$",
    bookIdPatternsExtra: ["^Tahdib-Al-Ahkam-Volume-\\d+-Tusi$"],
    bookNameFallback: ["Tahdhīb al-Aḥkām", "Tahdhib al-Ahkam"],
    /** Not in https://www.thaqalayn-api.net/api/v2/allbooks as of 2025 — no standalone Thaqalayn bookIds yet. */
    allowEmptyWhenNoApiMatch: true,
  },
  istibsar: {
    apiPrefix: "Al-Istibsar",
    referenceLabel: "Al-Istibsār",
    volumes: 4,
    output: "istibsar.json",
    bookIdPattern: "^Al-Istibsar-Volume-\\d+-Tusi$",
    bookIdPatternsExtra: ["^Al-Istibsār-Volume-\\d+-Tusi$"],
    bookNameFallback: ["Al-Istibsār", "Al-Istibsar"],
    allowEmptyWhenNoApiMatch: true,
  },
  "al-amali-mufid": {
    apiPrefix: "Al-Amali-Mufid",
    referenceLabel: "Al-Amālī (al-Mufīd)",
    volumes: 1,
    output: "al-amali-mufid.json",
    bookIdPattern: "^Al-Amali-Mufid$",
  },
  "al-amali-saduq": {
    apiPrefix: "Al-Amali-Saduq",
    referenceLabel: "Al-Amālī (al-Ṣaduq)",
    volumes: 1,
    output: "al-amali-saduq.json",
    bookIdPattern: "^Al-Amali-Saduq$",
  },
  "al-khisal": {
    apiPrefix: "Al-Khisal-Saduq",
    referenceLabel: "Al-Khiṣāl",
    volumes: 1,
    output: "al-khisal.json",
    bookIdPattern: "^Al-Khisal-Saduq$",
  },
  "al-tawhid": {
    apiPrefix: "Al-Tawhid-Saduq",
    referenceLabel: "Al-Tawḥīd",
    volumes: 1,
    output: "al-tawhid.json",
    bookIdPattern: "^Al-Tawhid-Saduq$",
  },
  "maani-al-akhbar": {
    apiPrefix: "Maani-al-Akhbar-Saduq",
    referenceLabel: "Maʿānī al-Akhbār",
    volumes: 1,
    output: "maani-al-akhbar.json",
    bookIdPattern: "^Maani-al-Akhbar-Saduq$",
  },
  "thawab-al-amal": {
    apiPrefix: "Thawab-al-Amal",
    referenceLabel: "Thawāb al-Aʿmāl wa ʿIqāb al-Aʿmāl",
    volumes: 1,
    output: "thawab-al-amal.json",
    bookIdPattern: "^Thawab-al-Amal-wa-iqab-al-Amal-Saduq$",
  },
  "uyoon-al-rida": {
    apiPrefix: "Uyun-akhbar-al-Rida",
    referenceLabel: "ʿUyūn akhbār al-Riḍā",
    volumes: 2,
    output: "uyoon-al-rida.json",
    bookIdPattern: "^Uyun-akhbar-al-Rida-Volume-\\d+-Saduq$",
    maxVolume: 2,
  },
  "nahj-al-balagha": {
    apiPrefix: "Nahj-al-Balagha",
    referenceLabel: "Nahj al-Balāgha",
    volumes: 1,
    output: "nahj-al-balagha.json",
    bookIdPattern: "^Nahj-al-Balagha-Radi$",
  },
};

const EN_STOPWORDS = new Set(
  `a an the and or but if in on at to for of as is was were be been being
  it its this that these those with from by into over after before then than
  so such not no nor too very can will just also only same other any all each
  both few more most some such than then them they their he she his her him
  we our you your i me my one two do does did doing done about which what when
  where who whom whose why how there here`.split(/\s+/)
);

export type HadithTopic =
  | "faith"
  | "prayer"
  | "fasting"
  | "charity"
  | "hajj"
  | "ethics"
  | "knowledge";

const TOPIC_RULES: { topic: HadithTopic; terms: string[] }[] = [
  {
    topic: "prayer",
    terms: ["prayer", "salah", "salat", "namaz", "prostration", "wudu", "ablution", "mosque"],
  },
  { topic: "fasting", terms: ["fasting", "ramadan", "sawm", "roza", "fast"] },
  { topic: "charity", terms: ["charity", "zakat", "sadaqah", "alms", "poor"] },
  { topic: "hajj", terms: ["hajj", "umrah", "pilgrimage", "kaaba", "mecca"] },
  {
    topic: "faith",
    terms: ["faith", "iman", "belief", "disbelief", "allah", "god", "quran", "prophet", "imam"],
  },
  {
    topic: "knowledge",
    terms: ["knowledge", "ilm", "learn", "scholar", "narrated", "reported", "hadith"],
  },
  { topic: "ethics", terms: ["ethics", "moral", "character", "righteous", "truthful", "honest"] },
];

export interface ApiBookMeta {
  bookId: string;
  BookName: string;
  englishName?: string;
  volume: number;
  idRangeMin: number;
  idRangeMax: number;
}

export interface ApiHadith {
  id: number;
  bookId: string;
  chapter?: string;
  category?: string;
  englishText?: string;
  arabicText?: string;
  /** Rare: if API adds Urdu later */
  urduText?: string;
  thaqalaynSanad?: string;
  URL?: string;
  volume?: number;
}

/** Normalized record written to JSON (preprocess-compatible). */
export interface JafriHadithRecord {
  collection: string;
  book: number;
  hadith_number: number;
  arabic: string;
  english: string;
  urdu_translation: string;
  narrator: string;
  chapter: string;
  sect: "jafri";
  grade: "Unknown";
  reference: string;
  keywords: string[];
  topic: HadithTopic;
}

export interface IntermediateHadith {
  collection: string;
  book: number;
  apiId: number;
  arabic: string;
  english: string;
  /** From API urduText when present; else filled offline (see fill-jafri-urdu-from-english.ts) */
  urdu?: string;
  chapter: string;
  narrator: string;
}

export function stripHtml(s: string): string {
  if (!s) return "";
  return s
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/json;q=0.9,*/*;q=0.8" },
  });
  if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
  return res.text();
}

/** GET /api/v2/allbooks */
export async function fetchFromThaqalaynAPIAllBooks(): Promise<ApiBookMeta[]> {
  const text = await fetchText(`${THAQALAYN_API}/allbooks`);
  return JSON.parse(text) as ApiBookMeta[];
}

/** GET single hadith JSON */
export async function fetchFromThaqalaynAPI(bookId: string, id: number): Promise<ApiHadith> {
  const url = `${THAQALAYN_API}/${encodeURIComponent(bookId)}/${id}`;
  const text = await fetchText(url);
  const data = JSON.parse(text) as ApiHadith;
  if ((data as unknown as { error?: string }).error) {
    throw new Error((data as unknown as { error: string }).error);
  }
  return data;
}

/** GET full book (bulk) — returns null on failure / empty */
export async function fetchBulkVolumes(bookId: string): Promise<ApiHadith[] | null> {
  try {
    const text = await fetchText(`${THAQALAYN_API}/${encodeURIComponent(bookId)}`);
    const data = JSON.parse(text) as unknown;
    if (Array.isArray(data)) return data as ApiHadith[];
  } catch {
    /* large payloads may timeout */
  }
  return null;
}

export function selectBookMetas(
  allBooks: ApiBookMeta[],
  slug: JafriCollectionSlug
): ApiBookMeta[] {
  const cfg = BOOK_CONFIG[slug];
  let metas: ApiBookMeta[] = [];
  if (cfg.explicitApiBookIds?.length) {
    const set = new Set(cfg.explicitApiBookIds);
    metas = allBooks.filter((b) => set.has(b.bookId));
  }
  if (metas.length === 0) {
    const patterns = [cfg.bookIdPattern, ...(cfg.bookIdPatternsExtra ?? [])];
    const seenId = new Set<string>();
    for (const p of patterns) {
      const re = new RegExp(p, "i");
      for (const b of allBooks) {
        if (re.test(b.bookId) && !seenId.has(b.bookId)) {
          seenId.add(b.bookId);
          metas.push(b);
        }
      }
    }
  }

  if (metas.length === 0 && cfg.bookNameFallback?.length) {
    const needles = cfg.bookNameFallback.map((s) => s.toLowerCase());
    metas = allBooks.filter((b) => {
      const bn = (b.BookName ?? "").toLowerCase();
      const en = (b.englishName ?? "").toLowerCase();
      return needles.some((n) => bn.includes(n) || en.includes(n));
    });
  }

  const byVol = new Map<number, ApiBookMeta>();
  for (const m of metas) {
    const prev = byVol.get(m.volume);
    if (!prev || m.bookId.length > prev.bookId.length) byVol.set(m.volume, m);
  }
  let sorted = [...byVol.values()].sort((a, b) => a.volume - b.volume);
  if (cfg.maxVolume != null) {
    const maxVol = cfg.maxVolume;
    sorted = sorted.filter((m) => m.volume <= maxVol);
  }
  if (sorted.length > cfg.volumes) {
    sorted = sorted.slice(0, cfg.volumes);
  }
  return sorted;
}

export function extractKeywordsFromEnglish(english: string, max = 28): string[] {
  const base = extractLatinKeywords(english, 80);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const w of base) {
    if (w.length < 3 || EN_STOPWORDS.has(w)) continue;
    if (seen.has(w)) continue;
    seen.add(w);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

export function classifyTopic(english: string, arabic: string): HadithTopic {
  const blob = `${english} ${arabic}`.toLowerCase();
  for (const { topic, terms } of TOPIC_RULES) {
    for (const t of terms) {
      if (blob.includes(t.toLowerCase())) return topic;
    }
  }
  return "ethics";
}

export function normalizeHadithRecord(
  slug: JafriCollectionSlug,
  row: IntermediateHadith,
  hadith_number: number,
  keywords: string[],
  topic: HadithTopic
): JafriHadithRecord {
  const collection = slug;
  const ref = `${BOOK_CONFIG[slug].referenceLabel} vol.${row.book} #${hadith_number}`;
  return {
    collection,
    book: row.book,
    hadith_number,
    arabic: row.arabic,
    english: row.english,
    urdu_translation: row.urdu ?? "",
    narrator: row.narrator,
    chapter: row.chapter,
    sect: "jafri",
    grade: "Unknown",
    reference: ref,
    keywords,
    topic,
  };
}

export function dedupeRecords(rows: IntermediateHadith[]): {
  kept: IntermediateHadith[];
  removed: number;
} {
  const seen = new Set<string>();
  const kept: IntermediateHadith[] = [];
  for (const r of rows) {
    const key = `${r.collection}\0${r.book}\0${r.apiId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(r);
  }
  return { kept, removed: rows.length - kept.length };
}

export function assignSequentialHadithNumbers(
  rows: IntermediateHadith[]
): JafriHadithRecord[] {
  const slug = rows[0]?.collection as JafriCollectionSlug | undefined;
  if (!slug) return [];

  const byBook = new Map<number, IntermediateHadith[]>();
  for (const r of rows) {
    if (!byBook.has(r.book)) byBook.set(r.book, []);
    byBook.get(r.book)!.push(r);
  }

  const out: JafriHadithRecord[] = [];
  for (const book of [...byBook.keys()].sort((a, b) => a - b)) {
    const list = byBook
      .get(book)!
      .sort((a, b) => a.apiId - b.apiId);
    let n = 1;
    for (const r of list) {
      const kw = extractKeywordsFromEnglish(r.english);
      const topic = classifyTopic(r.english, r.arabic);
      out.push(normalizeHadithRecord(slug, r, n, kw, topic));
      n += 1;
    }
  }
  return out;
}

/** Final dedupe by collection + book + hadith_number */
export function dedupeFinal(records: JafriHadithRecord[]): {
  kept: JafriHadithRecord[];
  removed: number;
} {
  const seen = new Set<string>();
  const kept: JafriHadithRecord[] = [];
  for (const r of records) {
    const key = `${r.collection}\0${r.book}\0${r.hadith_number}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(r);
  }
  return { kept, removed: records.length - kept.length };
}

function apiToIntermediate(
  slug: JafriCollectionSlug,
  h: ApiHadith,
  bookVol: number
): IntermediateHadith | null {
  const arabic = stripHtml(String(h.arabicText ?? "")).trim();
  const english = stripHtml(String(h.englishText ?? "")).trim();
  if (!arabic || !english) return null;
  const urduRaw = stripHtml(String(h.urduText ?? "")).trim();
  const chapter =
    stripHtml(String(h.chapter ?? h.category ?? "")).trim() || "General";
  const narrator = stripHtml(String(h.thaqalaynSanad ?? "")).trim();
  const id = typeof h.id === "number" ? h.id : parseInt(String(h.id), 10);
  return {
    collection: slug,
    book: bookVol,
    apiId: id,
    arabic,
    english,
    urdu: urduRaw || undefined,
    chapter,
    narrator,
  };
}

export function parseArgs(): {
  mode: "api" | "html";
  volume: number | null;
  from: number;
  to: number | null;
  max: number | null;
  delayMs: number;
} {
  const argv = process.argv.slice(2);
  const get = (k: string) => {
    const a = argv.find((x) => x.startsWith(`${k}=`));
    return a ? a.slice(k.length + 1) : undefined;
  };
  const mode = get("mode") === "html" ? "html" : "api";
  const volume = get("volume") ? parseInt(get("volume")!, 10) : null;
  const from = Math.max(1, parseInt(get("from") ?? "1", 10) || 1);
  const to = get("to") ? parseInt(get("to")!, 10) : null;
  const max = get("max") ? parseInt(get("max")!, 10) : null;
  const delayMs = Math.max(0, parseInt(get("delay-ms") ?? "350", 10) || 350);
  return { mode, volume, from, to, max, delayMs };
}

async function ingestApiForBook(
  slug: JafriCollectionSlug,
  meta: ApiBookMeta,
  opts: { from: number; to: number | null; max: number | null; delayMs: number },
  countRef: { n: number },
  out: IntermediateHadith[]
): Promise<void> {
  const bookId = meta.bookId;
  const v = meta.volume;
  const bulk = await fetchBulkVolumes(bookId);
  await sleep(opts.delayMs);

  if (bulk && bulk.length > 0) {
    console.log(`[api] Volume ${v}: ${bulk.length} rows`);
    for (const h of bulk) {
      if (opts.max != null && countRef.n >= opts.max) break;
      const id = typeof h.id === "number" ? h.id : 0;
      if (id < opts.from) continue;
      if (opts.to != null && id > opts.to) continue;
      const row = apiToIntermediate(slug, h, v);
      if (row) {
        out.push(row);
        countRef.n++;
      }
    }
    return;
  }

  const idMax = opts.to != null ? Math.min(opts.to, meta.idRangeMax) : meta.idRangeMax;
  const idMin = Math.max(meta.idRangeMin, opts.from);
  console.log(`[api] Volume ${v}: per-id fetch ${bookId} (ids ${idMin}–${idMax})…`);

  for (let id = idMin; id <= idMax; id++) {
    if (opts.max != null && countRef.n >= opts.max) break;
    const url = `${THAQALAYN_API}/${encodeURIComponent(bookId)}/${id}`;
    try {
      const text = await fetchText(url);
      const h = JSON.parse(text) as ApiHadith & { error?: string };
      if (h.error) continue;
      const row = apiToIntermediate(slug, h, v);
      if (row) {
        out.push(row);
        countRef.n++;
      }
    } catch {
      /* skip missing id */
    }
    await sleep(opts.delayMs);
  }
}

function extractNextDataJson(html: string): unknown | null {
  const m = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/i
  );
  if (!m) return null;
  try {
    return JSON.parse(m[1]!);
  } catch {
    return null;
  }
}

function findHadithPayload(obj: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 30) return null;
  if (!obj || typeof obj !== "object") return null;
  if (Array.isArray(obj)) {
    for (const x of obj) {
      const r = findHadithPayload(x, depth + 1);
      if (r) return r;
    }
    return null;
  }
  const o = obj as Record<string, unknown>;
  const ar = o.arabicText ?? o.arabic ?? o.textArabic ?? o.matn_ar;
  const en = o.englishText ?? o.english ?? o.translation ?? o.text_en;
  if (typeof ar === "string" && typeof en === "string" && ar.length > 15 && en.length > 15) {
    return o;
  }
  for (const v of Object.values(o)) {
    const r = findHadithPayload(v, depth + 1);
    if (r) return r;
  }
  return null;
}

function extractHadithUrls(html: string): Set<string> {
  const set = new Set<string>();
  const re = /\/hadith\/(\d+)\/(\d+)\/(\d+)\/(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    set.add(`${THAQALAYN}/hadith/${m[1]}/${m[2]}/${m[3]}/${m[4]}`);
  }
  return set;
}

async function discoverUrlsForBookPage(bookPageId: number): Promise<string[]> {
  const bookUrl = `${THAQALAYN}/book/${bookPageId}`;
  const html = await fetchText(bookUrl);
  const urls = extractHadithUrls(html);
  const chapterPaths: string[] = [];
  const relRe = new RegExp(`["']/chapter/${bookPageId}/(\\d+)/(\\d+)`, "g");
  let cm: RegExpExecArray | null;
  while ((cm = relRe.exec(html)) !== null) {
    chapterPaths.push(`${THAQALAYN}/chapter/${bookPageId}/${cm[1]}/${cm[2]}`);
  }
  const uniqueChapters = [...new Set(chapterPaths)];
  for (const cu of uniqueChapters.slice(0, 500)) {
    try {
      const chHtml = await fetchText(cu);
      extractHadithUrls(chHtml).forEach((u) => urls.add(u));
      await sleep(200);
    } catch {
      /* skip */
    }
  }
  return [...urls].sort();
}

function parseHadithHtmlPage(
  slug: JafriCollectionSlug,
  html: string,
  url: string,
  bookVol: number
): IntermediateHadith | null {
  const next = extractNextDataJson(html);
  const payload = next ? findHadithPayload(next) : null;
  if (!payload) return null;

  const arabic = stripHtml(String(payload.arabicText ?? payload.arabic ?? "")).trim();
  const english = stripHtml(String(payload.englishText ?? payload.english ?? "")).trim();
  if (!arabic || !english) return null;
  const urduHtml = stripHtml(String(payload.urduText ?? payload.urdu ?? "")).trim();

  const chapter = stripHtml(String(payload.chapter ?? payload.category ?? "")).trim() || "General";
  const narrator = stripHtml(String(payload.thaqalaynSanad ?? "")).trim();

  const pathMatch = url.match(/\/hadith\/(\d+)\/(\d+)\/(\d+)\/(\d+)/);
  const b = pathMatch ? parseInt(pathMatch[2]!, 10) : bookVol;
  const ch = pathMatch ? parseInt(pathMatch[3]!, 10) : 0;
  const n = pathMatch ? parseInt(pathMatch[4]!, 10) : 1;
  const apiId = ch * 100_000 + n;

  return {
    collection: slug,
    book: b,
    apiId,
    arabic,
    english,
    urdu: urduHtml || undefined,
    chapter,
    narrator,
  };
}

/** Crawl thaqalayn /book/{id} pages when API has no matching bookIds. */
export async function fetchFallbackHTML(
  slug: JafriCollectionSlug,
  bookPageIds: number[],
  opts: { max: number | null; delayMs: number }
): Promise<IntermediateHadith[]> {
  const out: IntermediateHadith[] = [];
  let added = 0;
  for (const pageId of bookPageIds) {
    console.log(`[html] Discovering hadith URLs under ${THAQALAYN}/book/${pageId} …`);
    let urls: string[] = [];
    try {
      urls = await discoverUrlsForBookPage(pageId);
    } catch (e) {
      console.warn(`[html] discovery failed for book page ${pageId}:`, (e as Error).message);
      continue;
    }
    console.log(`[html] Book page ${pageId}: ${urls.length} hadith URLs`);

    for (const url of urls) {
      if (opts.max != null && added >= opts.max) break;
      try {
        const html = await fetchText(url);
        const row = parseHadithHtmlPage(slug, html, url, 1);
        if (row) {
          out.push(row);
          added++;
        }
      } catch (e) {
        console.warn(`[WARN] ${url}:`, (e as Error).message);
      }
      await sleep(opts.delayMs);
    }
    if (opts.max != null && added >= opts.max) break;
  }
  return out;
}

export async function runJafriIngest(
  slug: JafriCollectionSlug,
  opts = parseArgs()
): Promise<void> {
  const cfg = BOOK_CONFIG[slug];
  const outPath = join(OUT_DIR, cfg.output);
  console.log(`Jafari ingest — ${slug}\n`);
  console.log(`Mode: ${opts.mode}`);
  console.log(`Output: ${outPath}\n`);

  let intermediate: IntermediateHadith[] = [];

  if (opts.mode === "api") {
    const allBooks = await fetchFromThaqalaynAPIAllBooks();
    let metas = selectBookMetas(allBooks, slug);
    if (opts.volume != null) {
      metas = metas.filter((m) => m.volume === opts.volume);
    }

    if (metas.length === 0) {
      const ids = cfg.htmlBookPageIds;
      if (ids?.length) {
        console.warn(
          `[api] No matching bookIds for ${slug}; falling back to HTML (${ids.length} book page(s)).`
        );
        intermediate = await fetchFallbackHTML(slug, ids, {
          max: opts.max,
          delayMs: opts.delayMs,
        });
      } else if (cfg.allowEmptyWhenNoApiMatch) {
        console.warn(
          `[api] ${slug}: no /allbooks entries yet — wrote []. Re-run if Thaqalayn adds API ids; set explicitApiBookIds or htmlBookPageIds in BOOK_CONFIG.${slug}.`
        );
        intermediate = [];
      } else {
        console.error(
          `[api] No books matched for ${slug}. Check https://www.thaqalayn-api.net/api/v2/allbooks — ` +
            `update BOOK_CONFIG.bookIdPattern, explicitApiBookIds, or htmlBookPageIds for HTML crawl.`
        );
        process.exitCode = 1;
        return;
      }
    } else {
      const countRef = { n: 0 };
      for (const meta of metas) {
        if (opts.max != null && countRef.n >= opts.max) break;
        await ingestApiForBook(slug, meta, opts, countRef, intermediate);
        if (opts.max != null && countRef.n >= opts.max) break;
      }
    }
  } else {
    const ids = cfg.htmlBookPageIds;
    if (!ids?.length) {
      console.error(`[html] Set BOOK_CONFIG.${slug}.htmlBookPageIds (thaqalayn /book/ IDs).`);
      process.exitCode = 1;
      return;
    }
    intermediate = await fetchFallbackHTML(slug, ids, {
      max: opts.max,
      delayMs: opts.delayMs,
    });
  }

  const deduped = dedupeRecords(intermediate);
  if (deduped.removed > 0) {
    console.log(`[dedupe] Removed ${deduped.removed} duplicates`);
  }

  let final = assignSequentialHadithNumbers(deduped.kept);
  const fin2 = dedupeFinal(final);
  if (fin2.removed > 0) {
    console.log(`[dedupe] Removed ${fin2.removed} duplicate slots`);
  }
  final = fin2.kept;

  final.sort((a, b) => a.book - b.book || a.hadith_number - b.hadith_number);

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(outPath, JSON.stringify(final, null, 2), "utf-8");

  console.log(`[final] Total written: ${final.length}`);
  console.log(
    "Next: npm run preprocess && npm run rebuild-index (respect Thaqalayn terms of use; data is for research.)"
  );
}
