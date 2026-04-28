/**
 * Graph QA Service
 * Allows AI Scholar to query the knowledge graph
 */

import { getNode, getRelations, getNeighbors } from "@/lib/graph/knowledge-graph";
import type { GraphNode } from "@/types/knowledge-graph";

export interface GraphQAResult {
  answer: string;
  entities: Array<{ id: string; name: string; type: string }>;
  relations: Array<{ from: string; relation: string; to: string }>;
}

/**
 * Get companions who fought in a specific battle
 */
export async function getCompanionsInBattle(battleName: string): Promise<GraphQAResult> {
  const slug = `battle-${battleName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")}`;
  const { nodes } = await getNeighbors(slug, 1);
  const companions = nodes.filter((n) => n.type === "sahabi");
  return {
    answer: companions.length > 0
      ? `${companions.length} companion(s) participated in ${battleName}: ${companions.map((c) => c.name).join(", ")}`
      : `No companions found for battle: ${battleName}`,
    entities: companions.map((c) => ({ id: c.id, name: c.name, type: c.type })),
    relations: companions.map((c) => ({ from: c.name, relation: "participated_in", to: battleName })),
  };
}

/**
 * Get battles a specific companion fought in
 */
export async function getBattlesOfCompanion(companionId: string): Promise<GraphQAResult> {
  const relations = await getRelations(companionId);
  const battles = relations.filter((r) => {
    const other = r.source.id === companionId ? r.target : r.source;
    return other.type === "battle";
  });
  const node = await getNode(companionId);
  const battleNames = battles.map((b) => (b.source.id === companionId ? b.target.name : b.source.name));
  return {
    answer: battles.length > 0
      ? `${node?.name ?? companionId} fought in: ${battleNames.join(", ")}`
      : `No battles found for companion: ${companionId}`,
    entities: battles.map((b) => {
      const other = b.source.id === companionId ? b.target : b.source;
      return { id: other.id, name: other.name, type: other.type };
    }),
    relations: battles.map((b) => ({
      from: node?.name ?? companionId,
      relation: b.relation,
      to: b.source.id === companionId ? b.target.name : b.source.name,
    })),
  };
}

/**
 * Get neighbors of an entity by ID
 */
export async function getEntityNeighbors(entityId: string, depth = 1): Promise<GraphQAResult> {
  const node = await getNode(entityId);
  if (!node) {
    return {
      answer: `Entity not found: ${entityId}`,
      entities: [],
      relations: [],
    };
  }
  const { nodes, edges } = await getNeighbors(entityId, depth);
  const mapEntries: [string, GraphNode][] = [
    ...nodes.map((n): [string, GraphNode] => [n.id, n]),
    [entityId, node],
  ];
  const nodeMap = new Map(mapEntries);
  const relations = edges.map((e) => ({
    from: nodeMap.get(e.source)?.name ?? e.source,
    relation: e.relation,
    to: nodeMap.get(e.target)?.name ?? e.target,
  }));
  return {
    answer: `${node.name} is connected to ${nodes.length} entity/entities: ${nodes.map((n) => n.name).join(", ")}`,
    entities: nodes.map((n) => ({ id: n.id, name: n.name, type: n.type })),
    relations,
  };
}

/**
 * Query the graph based on natural language intent
 * Used by AI Scholar for graph-backed answers
 */
export async function queryGraph(
  intent: "companions_in_battle" | "battles_of_companion" | "entity_neighbors",
  params: { battle?: string; companionId?: string; entityId?: string }
): Promise<GraphQAResult> {
  if (intent === "companions_in_battle" && params.battle) {
    return getCompanionsInBattle(params.battle);
  }
  if (intent === "battles_of_companion" && params.companionId) {
    return getBattlesOfCompanion(params.companionId);
  }
  if (intent === "entity_neighbors" && params.entityId) {
    return getEntityNeighbors(params.entityId);
  }
  return {
    answer: "Could not resolve graph query.",
    entities: [],
    relations: [],
  };
}
