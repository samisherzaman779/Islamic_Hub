/**
 * Single Prophet Genealogy API
 * GET /api/genealogy/[prophetId] — returns node + ancestors + descendants + lineage path
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const NODES_PATH = join(process.cwd(), "data", "processed", "genealogy-nodes.json");
const EDGES_PATH = join(process.cwd(), "data", "processed", "genealogy-edges.json");

interface Node {
  id: string;
  name: string;
  arabic?: string;
  type: string;
  generation?: number;
  data?: { label: string; type: string; isProphet: boolean };
}

interface Edge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

function getAncestors(edges: Edge[], nodeId: string): Set<string> {
  const ancestors = new Set<string>();
  const queue = [nodeId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    for (const e of edges) {
      if (e.target === current) {
        ancestors.add(e.source);
        queue.push(e.source);
      }
    }
  }
  return ancestors;
}

function getDescendants(edges: Edge[], nodeId: string): Set<string> {
  const descendants = new Set<string>();
  const queue = [nodeId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);

    for (const e of edges) {
      if (e.source === current) {
        descendants.add(e.target);
        queue.push(e.target);
      }
    }
  }
  return descendants;
}

function getLineagePath(edges: Edge[], nodeId: string): string[] {
  const path: string[] = [];
  let current: string | null = nodeId;

  while (current) {
    path.unshift(current);
    const edge = edges.find((e) => e.target === current);
    current = edge ? edge.source : null;
  }
  return path;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ prophetId: string }> }
) {
  const prophetId = (await params).prophetId;
  if (!prophetId) {
    return NextResponse.json({ error: "Missing prophet id" }, { status: 400 });
  }

  try {
    const [nodesRaw, edgesRaw] = await Promise.all([
      readFile(NODES_PATH, "utf-8"),
      readFile(EDGES_PATH, "utf-8"),
    ]);

    const nodes = JSON.parse(nodesRaw) as Node[];
    const edges = JSON.parse(edgesRaw) as Edge[];

    const node = nodes.find((n) => n.id === prophetId);
    if (!node) {
      return NextResponse.json({ error: "Prophet not found in genealogy" }, { status: 404 });
    }

    const ancestors = getAncestors(edges, prophetId);
    const descendants = getDescendants(edges, prophetId);
    const lineagePath = getLineagePath(edges, prophetId);

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    return NextResponse.json({
      node,
      ancestors: Array.from(ancestors).map((id) => nodeMap.get(id)).filter(Boolean),
      descendants: Array.from(descendants).map((id) => nodeMap.get(id)).filter(Boolean),
      lineagePath: lineagePath.map((id) => nodeMap.get(id)).filter(Boolean),
      edges: edges.filter(
        (e) =>
          ancestors.has(e.source) ||
          ancestors.has(e.target) ||
          descendants.has(e.source) ||
          descendants.has(e.target) ||
          e.source === prophetId ||
          e.target === prophetId
      ),
    });
  } catch (err) {
    console.error("[API] /api/genealogy/[prophetId]:", err);
    return NextResponse.json({ error: "Failed to load prophet genealogy" }, { status: 500 });
  }
}
