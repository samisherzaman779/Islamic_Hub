/**
 * Prophet Trees API
 * GET /api/genealogy/trees — returns all prophet tree definitions
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const TREES_PATH = join(process.cwd(), "data", "genealogy", "prophet-trees.json");

export async function GET() {
  try {
    const raw = await readFile(TREES_PATH, "utf-8");
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[API] /api/genealogy/trees:", err);
    return NextResponse.json({ error: "Failed to load prophet trees" }, { status: 500 });
  }
}
