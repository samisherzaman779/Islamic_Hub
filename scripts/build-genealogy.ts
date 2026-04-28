#!/usr/bin/env node
/**
 * Build Prophets Genealogy
 *
 * Reads data/genealogy/prophets-genealogy.json
 * Outputs:
 *   - data/processed/genealogy-nodes.json (React Flow compatible)
 *   - data/processed/genealogy-edges.json
 *
 * Usage: npx tsx scripts/build-genealogy.ts
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const INPUT = join(ROOT, "data", "genealogy", "prophets-genealogy.json");
const OUT_DIR = join(ROOT, "data", "processed");
const NODES_OUT = join(OUT_DIR, "genealogy-nodes.json");
const EDGES_OUT = join(OUT_DIR, "genealogy-edges.json");

interface GenealogyNode {
  id: string;
  name: string;
  arabic?: string;
  type: "prophet" | "person";
  generation?: number;
  order?: number;
  uncertainParent?: boolean;
  note?: string;
}

interface GenealogyEdge {
  source: string;
  target: string;
  relation: string;
  generationsSkipped?: boolean;
  note?: string;
}

interface GenealogyData {
  meta?: object;
  lineageBranches?: Array<{ id: string; name: string; rootId: string; description?: string }>;
  nodes: GenealogyNode[];
  edges: GenealogyEdge[];
}

interface ProcessedNode {
  id: string;
  name: string;
  arabic?: string;
  type: "prophet" | "person";
  generation?: number;
  order?: number;
  uncertainParent?: boolean;
  note?: string;
  /** React Flow node data */
  data: {
    label: string;
    arabic?: string;
    type: "prophet" | "person";
    isProphet: boolean;
  };
}

interface ProcessedEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
  generationsSkipped?: boolean;
  note?: string;
}

function buildEdgeId(source: string, target: string): string {
  return `e-${source}-${target}`;
}

async function main() {
  const raw = await readFile(INPUT, "utf-8");
  const data = JSON.parse(raw) as GenealogyData;

  const nodes: ProcessedNode[] = data.nodes.map((n) => ({
    id: n.id,
    name: n.name,
    arabic: n.arabic,
    type: n.type,
    generation: n.generation,
    order: n.order,
    uncertainParent: n.uncertainParent,
    note: n.note,
    data: {
      label: n.name,
      arabic: n.arabic,
      type: n.type,
      isProphet: n.type === "prophet",
    },
  }));

  const edges: ProcessedEdge[] = data.edges.map((e, i) => ({
    id: buildEdgeId(e.source, e.target),
    source: e.source,
    target: e.target,
    relation: e.relation,
    generationsSkipped: e.generationsSkipped,
    note: e.note,
  }));

  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(NODES_OUT, JSON.stringify(nodes, null, 2), "utf-8");
  await writeFile(EDGES_OUT, JSON.stringify(edges, null, 2), "utf-8");

  console.log(`[OK] genealogy-nodes.json (${nodes.length} nodes)`);
  console.log(`[OK] genealogy-edges.json (${edges.length} edges)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
