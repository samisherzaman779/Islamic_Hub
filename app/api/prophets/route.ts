/**
 * Prophets (Anbiya) API
 * GET /api/prophets — list all prophets
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const PROPHETS_PATH = join(process.cwd(), "data", "processed", "prophets.json");

export async function GET() {
  try {
    const raw = await readFile(PROPHETS_PATH, "utf-8");
    const prophets = JSON.parse(raw) as Array<{
      id: string;
      name: string;
      arabic: string;
      summary?: string;
      qawm?: string;
      quran_mentions: Array<{ surah: number; ayah: number }>;
    }>;
    return NextResponse.json({ prophets });
  } catch (err) {
    console.error("[API] /api/prophets:", err);
    return NextResponse.json({ prophets: [] }, { status: 200 });
  }
}
