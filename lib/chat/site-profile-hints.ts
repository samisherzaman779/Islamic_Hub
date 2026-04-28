/**
 * Resolves the user question to on-site profile URLs (Sahaba, Ahl al-Bayt, Prophets /entity)
 * and injects a [Source] block into AI Scholar context so the model can cite `knowledge` with real paths.
 */

import type { ChatCitation, ChatSource, ScholarResponse } from "@/types/chat";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getAllSahaba } from "@/lib/data/sahaba";
import { getAllAhlAlBayt } from "@/lib/data/ahl-al-bayt";

const NODES_PATH = join(process.cwd(), "data", "knowledge-graph", "nodes.json");

type GraphNode = {
  id: string;
  type: string;
  name: string;
  arabic?: string;
  href?: string;
};

type Candidate = {
  href: string;
  refLine: string;
  score: number;
};

let cachedProphetNodes: GraphNode[] | null = null;
let loadProphetsPromise: Promise<GraphNode[]> | null = null;

async function loadProphetNodes(): Promise<GraphNode[]> {
  if (cachedProphetNodes) return cachedProphetNodes;
  if (!loadProphetsPromise) {
    loadProphetsPromise = (async () => {
      const raw = await readFile(NODES_PATH, "utf-8");
      const all = JSON.parse(raw) as GraphNode[];
      const prophets = all.filter(
        (n) =>
          n.type === "prophet" &&
          typeof n.href === "string" &&
          n.href.startsWith("/entity/")
      );
      cachedProphetNodes = prophets;
      return prophets;
    })();
  }
  return loadProphetsPromise;
}

type ListsCache = { sahaba: Awaited<ReturnType<typeof getAllSahaba>>; ahl: Awaited<ReturnType<typeof getAllAhlAlBayt>>; prophets: GraphNode[] };
let listsCachePromise: Promise<ListsCache> | null = null;

async function getLists(): Promise<ListsCache> {
  if (!listsCachePromise) {
    listsCachePromise = Promise.all([getAllSahaba(), getAllAhlAlBayt(), loadProphetNodes()]).then(
      ([sahaba, ahl, prophets]) => ({ sahaba, ahl, prophets })
    );
  }
  return listsCachePromise;
}

function stripDiacritics(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normLatin(s: string): string {
  return stripDiacritics(s)
    .toLowerCase()
    .replace(/[ʾʼ'`ʿː:]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normArabic(s: string): string {
  return stripDiacritics(s)
    .replace(/[\u0640\u0610-\u061A\u06D6-\u06ED]/g, "")
    .replace(/\s+/g, "")
    .trim();
}

const LATIN_ALIASES: [string, string[]][] = [
  ["uthman", ["usman", "osman", "othman", "hazrat usman", "hazrat uthman"]],
  ["umar", ["umer", "omar", "hazrat umar"]],
  ["ali", ["hazrat ali", "mola ali"]],
  ["fatim", ["fatima", "sayyida", "binte rasool"]],
  ["muhammad", ["rasool", "nabi", "prophet", "hazrat muhammad"]],
];

function expandQueryWords(q: string): string[] {
  const w = new Set<string>();
  const nq = normLatin(q);
  for (const part of nq.split(/\s+/)) {
    if (part.length >= 2) w.add(part);
  }
  for (const [key, alts] of LATIN_ALIASES) {
    if (nq.includes(key)) {
      w.add(key);
      for (const a of alts) {
        for (const t of a.split(/\s+/)) w.add(normLatin(t));
      }
    }
  }
  return [...w].filter((x) => x.length >= 2);
}

function levenshtein(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  if (Math.abs(a.length - b.length) > 3) return 10;
  const m = a.length;
  const n = b.length;
  const dp: number[] = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const t = Math.min(
        dp[j]! + 1,
        dp[j - 1]! + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      prev = dp[j]!;
      dp[j] = t;
    }
  }
  return dp[n]!;
}

function scoreNameAgainstQuery(
  queryRaw: string,
  name: string,
  id: string,
  arabic?: string
): number {
  let best = 0;
  if (arabic) {
    const a = normArabic(arabic);
    const qs = queryRaw.replace(/\s/g, "");
    if (a.length >= 2 && /[\u0600-\u06FF]/.test(queryRaw) && normArabic(qs).length >= 2) {
      if (a.includes(normArabic(queryRaw)) || normArabic(queryRaw).includes(a.slice(0, 4))) {
        best = 120;
      }
    }
  }
  const nName = normLatin(name);
  const nId = normLatin(id.replace(/-/g, " "));
  const qWords = expandQueryWords(queryRaw);
  const nq = normLatin(queryRaw);
  for (const blob of [nName, nId]) {
    for (const qw of qWords) {
      if (qw.length < 3) continue;
      if (blob.includes(qw) || nq.includes(blob)) {
        best = Math.max(best, 60 + Math.min(30, blob.length));
      }
      for (const nw of blob.split(/\s+/)) {
        if (nw.length < 3) continue;
        if (nw === qw) best = Math.max(best, 95);
        else if (nw.includes(qw) || qw.includes(nw)) best = Math.max(best, 75);
        else if (qw.length >= 4 && nw.length >= 4) {
          const d = levenshtein(nw, qw);
          if (d <= 2) best = Math.max(best, 65 - d * 5);
        }
      }
    }
  }
  if (nq.length >= 5 && nName.includes(nq)) best = Math.max(best, 100);
  if (nq.length >= 4 && nId.includes(nq)) best = Math.max(best, 90);
  return best;
}

function sortDedupe(cands: Candidate[], limit: number): Candidate[] {
  cands.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const c of cands) {
    if (c.score < 28) continue;
    if (seen.has(c.href)) continue;
    seen.add(c.href);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export interface ResolvedProfileHint {
  href: string;
  ref: string;
  score: number;
  shortLabel: string;
}

export interface ResolveSiteProfileHintsResult {
  text: string;
  top: ResolvedProfileHint[];
}

/**
 * Produces a [Source] block + structured top links for post-processing.
 */
export async function resolveSiteProfileHints(
  query: string,
  lang: "ur" | "ar" | "en"
): Promise<ResolveSiteProfileHintsResult> {
  const q = (query || "").trim();
  if (q.length < 2) return { text: "", top: [] };

  const cands: Candidate[] = [];
  const { sahaba, ahl, prophets } = await getLists();

  for (const s of sahaba) {
    let sc = scoreNameAgainstQuery(q, s.name, s.id, s.arabic);
    if (s.category === "khulafa" || s.category === "ashra-mubashra") sc += 3;
    cands.push({
      href: `/sahaba/${s.id}`,
      refLine: `Sahaba — ${s.name} | /sahaba/${s.id}`,
      score: sc,
    });
  }

  for (const p of ahl) {
    const sc = scoreNameAgainstQuery(q, p.name, p.id, p.arabic);
    cands.push({
      href: `/ahl-al-bayt/${p.id}`,
      refLine: `Ahl al-Bayt — ${p.name} | /ahl-al-bayt/${p.id}`,
      score: sc + 1,
    });
  }

  for (const n of prophets) {
    if (!n.href) continue;
    const sc = scoreNameAgainstQuery(q, n.name, n.id, n.arabic);
    cands.push({
      href: n.href,
      refLine: `Prophet (profile) — ${n.name} | ${n.href}`,
      score: sc,
    });
  }

  const top = sortDedupe(cands, 4);
  if (top.length === 0) return { text: "", top: [] };

  const intro =
    lang === "ur"
      ? "اِن صفحات پر اسی پلیٹ فارم پر تفصیلی پروفائلز ہیں — اگر صارف کسی ہستی کے بارے میں پوچھے تو پہلے اِن روابط کی طرف رہنمائی کریں اور `knowledge` قسم کی حوالہ میں درجہ ذیل مکمل سطر (path سمیت) دیں تاکہ UI لنک بنا سکے۔"
      : lang === "ar"
        ? "ملفات تعريفية على الموقع — عند سؤال عن شخصية اربط بها مباشرة: أضف اقتباسًا من نوع knowledge يتضمّن المسار أدناه."
        : "These are **exact on-site profile pages** on this app. If the user asks about a person, **prioritize** pointing them here; add a `knowledge` citation whose `ref` line includes the path so the link works.";

  const lines = top.map(
    (t) =>
      `- ${t.href} — use knowledge citation ref exactly: ${t.refLine}`
  );

  const topOut: ResolvedProfileHint[] = top.map((t) => ({
    href: t.href,
    ref: t.refLine,
    score: t.score,
    shortLabel: t.refLine.split("|")[0]?.trim() ?? t.href,
  }));

  return {
    text: `[Source app | knowledge | matched on-site profile pages | hybrid=0.99 | vector=0.99]
${intro}
${lines.join("\n")}

Also keep citing Quran / Hadith from the verified scripture context above when on-topic.`,
    top: topOut,
  };
}

/** @deprecated use resolveSiteProfileHints; kept for call sites that only need text */
export async function buildSiteProfileHintsBlock(
  query: string,
  lang: "ur" | "ar" | "en"
): Promise<string> {
  const r = await resolveSiteProfileHints(query, lang);
  return r.text;
}

/**
 * If the model omitted a `knowledge` link but we confidently matched a profile, add chip + card row.
 */
export function injectProfileKnowledgeFromHints(
  response: ScholarResponse,
  top: ResolvedProfileHint[],
  lang: "ur" | "ar" | "en"
): ScholarResponse {
  if (!top.length) return response;
  const best = top[0]!;
  if (best.score < 42) return response;
  const hasHref = (ref: string) => ref.includes(best.href);
  if ((response.citations ?? []).some((c) => hasHref(c.ref))) return response;
  if ((response.sources ?? []).some((s) => hasHref(s.ref))) return response;
  const ref = best.ref;
  const hint =
    lang === "ur"
      ? "مکمل پروفائل اسی ویب سائٹ پر — لنک کھولیں۔"
      : lang === "ar"
        ? "السيرة على الموقع — استخدم الرابط."
        : "Full profile on this site — open the link above.";
  const extraCit: ChatCitation = {
    type: "knowledge",
    ref,
    urdu_translation: lang === "ur" ? hint : undefined,
    english_translation: lang === "en" || lang === "ar" ? hint : undefined,
  };
  const newSource: ChatSource = { type: "knowledge", ref };
  return {
    ...response,
    sources: [...(response.sources ?? []), newSource],
    citations: [...(response.citations ?? []), extraCit],
  };
}
