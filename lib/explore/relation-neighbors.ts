import type { GraphNode } from "@/types/knowledge-graph";
import type { KnowledgeGraphFullData } from "@/lib/explore/knowledge-graph-full";
import { formatRelationLabel } from "@/lib/explore/relation-display";

export interface RelationExplorerRow {
  name: string;
  type: string;
  relation: string;
  href?: string;
  via?: string;
  hop: 1 | 2;
}

/** Two-hop paths: focal → mid → end (end not reachable in one hop from focal). */
export function twoHopNeighborRows(
  focalId: string,
  graph: KnowledgeGraphFullData,
  filterRelation: string
): RelationExplorerRow[] {
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const links = graph.links;

  const directTargets = new Set<string>();
  for (const l of links) {
    if (l.source === focalId) directTargets.add(l.target);
    else if (l.target === focalId) directTargets.add(l.source);
  }

  const out: RelationExplorerRow[] = [];
  const seenEnd = new Set<string>([focalId, ...directTargets]);

  for (const midId of directTargets) {
    const e0 =
      links.find((l) => l.source === focalId && l.target === midId) ||
      links.find((l) => l.target === focalId && l.source === midId);
    if (!e0) continue;
    if (filterRelation && e0.relation !== filterRelation) continue;

    const mid = nodeMap.get(midId);
    if (!mid) continue;

    for (const l of links) {
      if (l.source !== midId && l.target !== midId) continue;
      const endId = l.source === midId ? l.target : l.source;
      if (endId === focalId) continue;
      if (directTargets.has(endId)) continue;

      const r1 = e0.relation;
      const r2 = l.relation;
      const end = nodeMap.get(endId);
      if (!end) continue;
      if (seenEnd.has(endId)) continue;
      seenEnd.add(endId);

      const relationDisplay = `${formatRelationLabel(r1)} → ${mid.name} → ${formatRelationLabel(r2)}`;
      out.push({
        name: end.name,
        type: end.type,
        relation: relationDisplay,
        href: end.href,
        via: mid.name,
        hop: 2,
      });
    }
  }
  return out;
}

export function findMatchingNodes(query: string, nodes: GraphNode[], limit = 25): GraphNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return nodes
    .filter((n) => n.id.toLowerCase().includes(q) || n.name.toLowerCase().includes(q))
    .slice(0, limit);
}
