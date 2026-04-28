/**
 * Sahaba keyword search
 * Matches queries like "Who was Abu Huraira?" against the Sahaba dataset
 */

import { getAllSahaba } from "@/lib/data/sahaba";
import type { Sahabi } from "@/types/sahaba";

export interface SahabiSearchResult {
  type: "sahaba";
  id: string;
  name: string;
  arabic: string;
  role: string;
  score: number;
  excerpt?: string;
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\w\s\u0600-\u06FF]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function matchScore(sahabi: Sahabi, tokens: string[]): number {
  const searchable = [
    sahabi.name,
    sahabi.arabic,
    sahabi.kunya ?? "",
    sahabi.role,
    ...(sahabi.known_for ?? []),
    sahabi.tribe ?? "",
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const t of tokens) {
    if (searchable.includes(t)) score += 2;
    else if (searchable.includes(t.slice(0, -1))) score += 1;
  }
  return score;
}

export async function searchSahaba(
  query: string,
  topK = 5
): Promise<SahabiSearchResult[]> {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return [];

  const sahaba = await getAllSahaba();
  const scored = sahaba
    .map((s) => ({
      sahabi: s,
      score: matchScore(s, tokens),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored.map(({ sahabi, score }) => ({
    type: "sahaba" as const,
    id: sahabi.id,
    name: sahabi.name,
    arabic: sahabi.arabic,
    role: sahabi.role,
    score: score / Math.max(tokens.length * 2, 1),
    excerpt: sahabi.biography?.slice(0, 120) + (sahabi.biography?.length > 120 ? "…" : ""),
  }));
}
