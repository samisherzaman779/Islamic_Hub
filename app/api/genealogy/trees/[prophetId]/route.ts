/**
 * Single Prophet Tree API
 * GET /api/genealogy/trees/[prophetId] — returns tree for prophet (or tree containing prophet)
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const TREES_PATH = join(process.cwd(), "data", "genealogy", "prophet-trees.json");

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ prophetId: string }> }
) {
  const prophetId = (await params).prophetId;
  if (!prophetId) {
    return NextResponse.json({ error: "Missing prophet id" }, { status: 400 });
  }

  try {
    const raw = await readFile(TREES_PATH, "utf-8");
    const data = JSON.parse(raw) as {
      trees: Record<string, { title: string; rootId: string; nodes: unknown[]; edges: unknown[] }>;
      prophetToTree: Record<string, string>;
    };
    const treeKey = data.prophetToTree?.[prophetId];
    const tree = treeKey ? data.trees?.[treeKey] : null;
    if (!tree) {
      return NextResponse.json({ error: "Tree not found for prophet" }, { status: 404 });
    }
    return NextResponse.json({ ...tree, treeKey });
  } catch (err) {
    console.error("[API] /api/genealogy/trees/[prophetId]:", err);
    return NextResponse.json({ error: "Failed to load prophet tree" }, { status: 500 });
  }
}
