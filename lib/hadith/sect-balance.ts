import type { HybridSearchResult } from "@/lib/search/hybrid-search";

/**
 * Merge hybrid rows by `id`, keep first occurrence (higher score first if callers sort before merge).
 */
export function mergeHybridById(
  a: HybridSearchResult[],
  b: HybridSearchResult[]
): HybridSearchResult[] {
  const seen = new Set<string>();
  const out: HybridSearchResult[] = [];
  for (const r of a) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      out.push(r);
    }
  }
  for (const r of b) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      out.push(r);
    }
  }
  return out.sort((x, y) => y.score - x.score);
}

/**
 * When both exist, take up to half the budget from Sunni and from Jafari, then fill by score.
 */
export function pickHadithBalancedBySect(
  hadithSorted: HybridSearchResult[],
  maxTotal: number
): HybridSearchResult[] {
  if (hadithSorted.length === 0 || maxTotal <= 0) return [];
  const sunni = hadithSorted.filter((h) => (h.sect ?? "sunni") === "sunni");
  const jafri = hadithSorted.filter((h) => h.sect === "jafri");
  const half = Math.ceil(maxTotal / 2);
  const picked: HybridSearchResult[] = [];
  for (let i = 0; i < Math.min(half, sunni.length); i++) picked.push(sunni[i]!);
  for (let i = 0; i < Math.min(half, jafri.length); i++) picked.push(jafri[i]!);
  const used = new Set(picked.map((h) => h.id));
  for (const h of hadithSorted) {
    if (picked.length >= maxTotal) break;
    if (!used.has(h.id)) {
      picked.push(h);
      used.add(h.id);
    }
  }
  return picked.slice(0, maxTotal);
}
