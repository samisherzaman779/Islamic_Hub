/**
 * Single Prophet Family API
 * GET /api/genealogy/families/[prophetId] — returns one prophet's detailed family tree
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const FAMILIES_PATH = join(process.cwd(), "data", "genealogy", "prophet-families.json");

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ prophetId: string }> }
) {
  const prophetId = (await params).prophetId;
  if (!prophetId) {
    return NextResponse.json({ error: "Missing prophet id" }, { status: 400 });
  }

  try {
    const raw = await readFile(FAMILIES_PATH, "utf-8");
    const data = JSON.parse(raw) as { families: Record<string, unknown> };
    const family = data.families?.[prophetId];
    if (!family) {
      return NextResponse.json({ error: "Prophet family not found" }, { status: 404 });
    }
    return NextResponse.json(family);
  } catch (err) {
    console.error("[API] /api/genealogy/families/[prophetId]:", err);
    return NextResponse.json({ error: "Failed to load prophet family" }, { status: 500 });
  }
}
