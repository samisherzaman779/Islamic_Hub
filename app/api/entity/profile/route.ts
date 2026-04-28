/**
 * Entity profile for graph entity pages (Sahaba, Hadith narrators, Islamic scholars)
 * GET /api/entity/profile?id=aisha-bint-abi-bakr
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";

const ROOT = process.cwd();

export type SahabiProfileRecord = {
  id: string;
  name: string;
  arabic: string;
  biography?: string;
  role?: string;
  category?: string;
  hadith_narrated?: number;
  known_for?: string[];
  battles?: string[];
  birth_year?: number;
  death_year?: number;
  tribe?: string;
  kunya?: string;
  relations?: Record<string, string | string[]>;
};

export type ScholarProfileRecord = {
  id: string;
  name: string;
  arabic: string;
  href?: string;
  summary?: string;
  biography?: string;
  notable_works?: string[];
  references?: string[];
  era?: string;
  birth_year?: number;
  death_year?: number;
  milestones?: Array<{ id?: string; year?: string; label: string }>;
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id?.trim()) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  try {
    const sahabaRaw = await readFile(join(ROOT, "data", "sahaba", "sahaba.json"), "utf-8");
    const sahaba = JSON.parse(sahabaRaw) as SahabiProfileRecord[];
    const s = sahaba.find((x) => x.id === id);
    if (s) {
      return NextResponse.json({ kind: "sahabi" as const, data: s });
    }
  } catch {
    /* optional */
  }

  try {
    const schRaw = await readFile(
      join(ROOT, "data", "knowledge-graph", "islamic-scholars.json"),
      "utf-8"
    );
    const scholars = JSON.parse(schRaw) as ScholarProfileRecord[];
    const sc = scholars.find((x) => x.id === id);
    if (sc) {
      return NextResponse.json({ kind: "scholar" as const, data: sc });
    }
  } catch {
    /* optional */
  }

  return NextResponse.json({ kind: "none" as const, data: null });
}
