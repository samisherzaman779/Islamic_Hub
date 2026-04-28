/**
 * Islamic Knowledge Graph service
 * Loads graph once, caches in memory
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { GraphNode, GraphEdge, GraphRelation } from "@/types/knowledge-graph";

const ROOT = process.cwd();
const NODES_PATH = join(ROOT, "data", "knowledge-graph", "nodes.json");
const EDGES_PATH = join(ROOT, "data", "knowledge-graph", "edges.json");
const SAHABA_PATH = join(ROOT, "data", "sahaba", "sahaba.json");
const ISLAMIC_SCHOLARS_PATH = join(ROOT, "data", "knowledge-graph", "islamic-scholars.json");

let nodesCache: GraphNode[] | null = null;
let edgesCache: GraphEdge[] | null = null;
let nodesById: Map<string, GraphNode> | null = null;

/**
 * Ensures Explore graph filters work for "hadith" (narrators) and "scholar":
 * - Sahabah with category "narrator" are typed as `hadith` (seed data may still say `sahabi`).
 * - Classical scholars are appended from `islamic-scholars.json` with edges to the Prophet ﷺ.
 */
async function augmentGraph(nodes: GraphNode[], edges: GraphEdge[]): Promise<void> {
  try {
    const sahabaRaw = await readFile(SAHABA_PATH, "utf-8");
    const sahaba = JSON.parse(sahabaRaw) as Array<{ id: string; category?: string }>;
    const narratorIds = new Set(
      sahaba.filter((s) => s.category === "narrator").map((s) => s.id)
    );
    for (const n of nodes) {
      if (narratorIds.has(n.id) && n.type === "sahabi") {
        n.type = "hadith";
      }
    }
  } catch {
    // optional file
  }

  try {
    const scholarsRaw = await readFile(ISLAMIC_SCHOLARS_PATH, "utf-8");
    const scholars = JSON.parse(scholarsRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      href?: string;
    }>;
    const existingIds = new Set(nodes.map((n) => n.id));
    const prophetId = "prophet-muhammad";
    const hasProphet = existingIds.has(prophetId);

    for (const sch of scholars) {
      if (existingIds.has(sch.id)) continue;
      existingIds.add(sch.id);
      nodes.push({
        id: sch.id,
        type: "scholar",
        name: sch.name,
        arabic: sch.arabic,
        href: sch.href,
      });
      if (hasProphet) {
        edges.push({
          source: sch.id,
          relation: "preserves_tradition_of",
          target: prophetId,
        });
      }
    }
  } catch {
    // optional file
  }
}

async function loadGraph(): Promise<{
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodesById: Map<string, GraphNode>;
}> {
  if (nodesCache && edgesCache && nodesById) {
    return { nodes: nodesCache, edges: edgesCache, nodesById };
  }

  try {
    const [nodesRaw, edgesRaw] = await Promise.all([
      readFile(NODES_PATH, "utf-8"),
      readFile(EDGES_PATH, "utf-8"),
    ]);

    const nodes = JSON.parse(nodesRaw) as GraphNode[];
    const edges = JSON.parse(edgesRaw) as GraphEdge[];

    await augmentGraph(nodes, edges);

    nodesCache = nodes;
    edgesCache = edges;
    nodesById = new Map(nodes.map((n) => [n.id, n]));

    return { nodes, edges, nodesById };
  } catch (err) {
    console.warn("[knowledge-graph] Failed to load:", (err as Error).message);
    nodesCache = [];
    edgesCache = [];
    nodesById = new Map();
    return { nodes: [], edges: [], nodesById: new Map() };
  }
}

export async function getNode(id: string): Promise<GraphNode | null> {
  const { nodesById } = await loadGraph();
  return nodesById.get(id) ?? null;
}

export async function getRelations(nodeId: string): Promise<GraphRelation[]> {
  const { nodesById, edges } = await loadGraph();
  const relations: GraphRelation[] = [];

  for (const e of edges) {
    if (e.source !== nodeId && e.target !== nodeId) continue;

    const sourceNode = nodesById.get(e.source);
    const targetNode = nodesById.get(e.target);
    if (!sourceNode || !targetNode) continue;

    if (e.source === nodeId) {
      relations.push({ source: sourceNode, relation: e.relation, target: targetNode });
    } else {
      relations.push({ source: targetNode, relation: e.relation, target: sourceNode });
    }
  }

  return relations;
}

export async function getNeighbors(
  nodeId: string,
  depth = 1
): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  const { nodesById, edges } = await loadGraph();
  const seen = new Set<string>([nodeId]);
  const neighborIds = new Set<string>();
  const resultEdges: GraphEdge[] = [];
  let current = new Set<string>([nodeId]);

  for (let d = 0; d < depth; d++) {
    const next = new Set<string>();
    for (const e of edges) {
      const inCurrent = current.has(e.source) || current.has(e.target);
      if (!inCurrent) continue;

      const other = current.has(e.source) ? e.target : e.source;
      if (!seen.has(other)) {
        next.add(other);
        neighborIds.add(other);
        resultEdges.push(e);
      }
    }
    next.forEach((id) => seen.add(id));
    current = next;
  }

  const nodes = Array.from(neighborIds)
    .map((id) => nodesById.get(id))
    .filter((n): n is GraphNode => n != null);

  return { nodes, edges: resultEdges };
}

export async function getGraphData(): Promise<{
  nodes: GraphNode[];
  links: Array<{ source: string; target: string; relation: string }>;
}> {
  const { nodes, edges } = await loadGraph();
  return {
    nodes,
    links: edges.map((e) => ({ source: e.source, target: e.target, relation: e.relation })),
  };
}
