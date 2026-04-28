/**
 * Graph-based search: detect entity, expand neighbors, rank
 */

import { getNode, getNeighbors, getRelations } from "@/lib/graph/knowledge-graph";

export interface GraphSearchResult {
  type: "graph";
  id: string;
  name: string;
  arabic?: string;
  nodeType: string;
  href?: string;
  score: number;
  relations?: Array<{ relation: string; target: string; targetName: string }>;
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\w\s\u0600-\u06FF]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function matchScore(name: string, arabic: string | undefined, tokens: string[]): number {
  const searchable = `${name} ${arabic ?? ""}`.toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (searchable.includes(t)) score += 2;
  }
  return score;
}

export async function graphSearch(
  query: string,
  topK = 10
): Promise<GraphSearchResult[]> {
  const trimmed = query?.trim();
  if (!trimmed || trimmed.length < 2) return [];

  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return [];

  const { getGraphData } = await import("@/lib/graph/knowledge-graph");
  const { nodes } = await getGraphData();

  const scored = nodes
    .map((n) => ({
      node: n,
      score: matchScore(n.name, n.arabic, tokens),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  const results: GraphSearchResult[] = [];
  for (const { node, score } of scored) {
    const relations = await getRelations(node.id);
    results.push({
      type: "graph",
      id: node.id,
      name: node.name,
      arabic: node.arabic,
      nodeType: node.type,
      href: node.href,
      score: score / Math.max(tokens.length * 2, 1),
      relations: relations.slice(0, 5).map((r) => ({
        relation: r.relation,
        target: r.target.id,
        targetName: r.target.name,
      })),
    });
  }

  return results;
}

export async function getEntityNeighbors(entityId: string, depth = 1) {
  return getNeighbors(entityId, depth);
}
