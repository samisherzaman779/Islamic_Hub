/**
 * Prophets Genealogy API
 * GET /api/genealogy — returns full genealogy (nodes + edges + branches)
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const NODES_PATH = join(process.cwd(), "data", "processed", "genealogy-nodes.json");
const EDGES_PATH = join(process.cwd(), "data", "processed", "genealogy-edges.json");
const SOURCE_PATH = join(process.cwd(), "data", "genealogy", "prophets-genealogy.json");

export async function GET() {
  try {
    const [nodesRaw, edgesRaw, sourceRaw] = await Promise.all([
      readFile(NODES_PATH, "utf-8").catch(() => "[]"),
      readFile(EDGES_PATH, "utf-8").catch(() => "[]"),
      readFile(SOURCE_PATH, "utf-8").catch(() => "{}"),
    ]);

    const nodes = JSON.parse(nodesRaw);
    const edges = JSON.parse(edgesRaw);
    const source = JSON.parse(sourceRaw) as { lineageBranches?: unknown[]; meta?: unknown };

    return NextResponse.json({
      nodes,
      edges,
      lineageBranches: source.lineageBranches ?? [],
      meta: source.meta ?? {},
    });
  } catch (err) {
    console.error("[API] /api/genealogy:", err);
    return NextResponse.json({ error: "Failed to load genealogy" }, { status: 500 });
  }
}
