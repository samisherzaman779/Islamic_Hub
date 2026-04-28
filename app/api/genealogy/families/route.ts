/**
 * Prophet Families API
 * GET /api/genealogy/families — returns all prophet family trees
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const FAMILIES_PATH = join(process.cwd(), "data", "genealogy", "prophet-families.json");

export async function GET() {
  try {
    const raw = await readFile(FAMILIES_PATH, "utf-8");
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[API] /api/genealogy/families:", err);
    return NextResponse.json({ error: "Failed to load prophet families" }, { status: 500 });
  }
}
