/**
 * Tighten "Related sources" for knowledge-graph figures (Sahaba / Ahl al-Bayt).
 * - Enrich embedding queries (disambiguation).
 * - Reject chunks that mention the wrong homonym (e.g. another "Fatimah").
 * - Require identity cues in chunk text for semantic hits (not graph-curated ayahs).
 */

import type { GraphNode } from "@/types/knowledge-graph";
import type { HybridSearchResult } from "@/lib/search/hybrid-search";

/** Optional extra context for embedding — reduces generic vector matches. */
const QUERY_ENRICHMENT: Record<string, string> = {
  "fatimah-al-zahra":
    "daughter of Prophet Muhammad, wife of Ali ibn Abi Talib, Ahl al-Bayt, Fatima Zahra",
  "ali-ibn-abi-talib": "fourth caliph, cousin and son-in-law of Prophet Muhammad, Ahl al-Bayt",
  "imam-ali-ibn-abi-talib": "fourth caliph, cousin and son-in-law of Prophet Muhammad, Ahl al-Bayt",
};

/** Case-insensitive exclusions: if any matches, chunk is not about this figure. */
const TEXT_EXCLUSIONS: Record<string, RegExp[]> = {
  "fatimah-al-zahra": [
    /bint\s+abu\s+hubaysh/i,
    /bint\s+ab[iī]\s+hubaysh/i,
    /فاطمة\s+بنت\s+أبي\s+حبيش/,
    /fatimah\s+bint\s+abu\s+hubaysh/i,
  ],
};

const STOP = new Set([
  "ibn",
  "bint",
  "abu",
  "umm",
  "al",
  "the",
  "of",
  "and",
]);

function haystackFromResult(r: HybridSearchResult): string {
  return [
    r.arabic,
    r.urdu_translation,
    r.english_translation ?? "",
    r.reference ?? "",
    r.narrator ?? "",
    ...(r.keywords ?? []),
    r.topic ?? "",
  ]
    .join("\n")
    .toLowerCase();
}

/**
 * Curated graph ayahs bypass this — they are editor-linked.
 * Semantic Quran/Hadith must pass identity checks.
 */
export function figureSemanticChunkMatches(node: GraphNode, r: HybridSearchResult): boolean {
  const raw = haystackFromResult(r);
  const ex = TEXT_EXCLUSIONS[node.id];
  if (ex?.some((re) => re.test(raw))) return false;

  const specific = FIGURE_IDENTITY_MATCHERS[node.id];
  if (specific) return specific(raw, node);

  return genericNameMatch(node, raw);
}

function genericNameMatch(node: GraphNode, h: string): boolean {
  if (node.arabic?.trim()) {
    const ar = node.arabic.trim();
    if (h.includes(ar.toLowerCase())) return true;
    const parts = ar.split(/\s+/).filter((p) => p.length > 2);
    if (parts.length >= 2 && parts.every((p) => h.includes(p.toLowerCase()))) return true;
  }

  const words = node.name
    .toLowerCase()
    .replace(/[^a-z\s\u0600-\u06FF]/gi, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));

  if (words.length === 0) return false;
  let hits = 0;
  for (const w of words) {
    if (h.includes(w)) hits++;
  }
  if (words.length >= 2) return hits >= 2;
  return hits >= 1;
}

/** Identity rules for ambiguous / high-traffic names. */
const FIGURE_IDENTITY_MATCHERS: Record<
  string,
  (h: string, node: GraphNode) => boolean
> = {
  "fatimah-al-zahra": (h, node) => {
    if (TEXT_EXCLUSIONS["fatimah-al-zahra"]?.some((re) => re.test(h))) return false;
    const hasFatimah =
      /(فاطمة|فاطمه)/.test(h) || /(fatimah|fatima)(?![a-z])/i.test(h);
    const hasZahra =
      /(al-zahra|al zahra|zahra|الزهراء|زهراء)/.test(h) ||
      (node.arabic && h.includes(node.arabic.toLowerCase().replace(/\s+/g, " ")));
    const familyCue =
      /(علي|علی|ali|ibn abi talib|ابن أبي طالب)/.test(h) &&
      /(فاطمة|fatimah|fatima|فاطمه)/.test(h);
    const daughterCue =
      /(daughter|ابنة|بنت).{0,40}(prophet|apostle|muhammad|محمد|رسول)/i.test(h) ||
      /(prophet|apostle).{0,40}(daughter|فاطمة|fatimah)/i.test(h);

    if (!hasFatimah) return false;
    return hasZahra || familyCue || daughterCue;
  },
};

export function buildFigureConnectionQuery(node: GraphNode): string {
  const typeHint =
    node.type === "ahl_al_bayt"
      ? "Ahl al-Bayt member of the Prophet's household"
      : node.type === "sahabi"
        ? "Companion of Prophet Muhammad Sahabi"
        : "";
  const enrich = QUERY_ENRICHMENT[node.id] ?? "";
  return [node.name, node.arabic, typeHint, enrich].filter(Boolean).join(" ").trim();
}

export function filterFigureSemanticResults(
  node: GraphNode,
  results: HybridSearchResult[]
): HybridSearchResult[] {
  return results.filter((r) => figureSemanticChunkMatches(node, r));
}

/** Parse `quran-108-1` style ids from knowledge-graph Quran nodes. */
export function parseQuranGraphNodeId(id: string): { surah: number; ayah: number } | null {
  const m = /^quran-(\d+)-(\d+)$/.exec(id);
  if (!m) return null;
  return { surah: parseInt(m[1]!, 10), ayah: parseInt(m[2]!, 10) };
}
