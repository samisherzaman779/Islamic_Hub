/**
 * Single Prophet API
 * GET /api/prophet/[id] — get prophet by id
 * Returns full structured data: summary, key_events, miracles (Mu'jizat), sources, timeline, ai_insights
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

function mapDeepStrings(value: unknown, fn: (s: string) => string): unknown {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapDeepStrings(v, fn));
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = mapDeepStrings(v, fn);
    }
    return out;
  }
  return value;
}

const PROPHETS_PATH = join(process.cwd(), "data", "processed", "prophets.json");
const MIRACLES_PATH = join(process.cwd(), "data", "prophets", "miracles.json");

interface Miracle {
  id: string;
  title: string;
  description: string;
  quran_reference: string | null;
  hadith_reference: string | null;
  related_entities: string[];
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const id = (await params).id;
  if (!id) {
    return NextResponse.json({ error: "Missing prophet id" }, { status: 400 });
  }

  try {
    const [prophetsRaw, miraclesRaw] = await Promise.all([
      readFile(PROPHETS_PATH, "utf-8"),
      readFile(MIRACLES_PATH, "utf-8").catch(() => "{}"),
    ]);

    const prophets = JSON.parse(prophetsRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      summary?: string;
      key_events?: string[] | Array<{ id?: string; title?: string; description?: string; type?: string; location?: string; relatedEntities?: string[]; quranRef?: { surah: number; ayah: number } }>;
      miracles?: string[];
      qawm?: string;
      locations?: string[];
      timeline?: {
        era?: string;
        approximate?: string;
        milestones?: Array<{ id?: string; year: string; label: string }>;
      };
      sources?: { quran: boolean; hadith?: string | null; tafsir?: string[] };
      ai_insights?: { summary?: string; key_insights?: string[]; relationship_explanations?: string[] };
      quran_mentions: Array<{ surah: number; ayah: number; arabic?: string }>;
    }>;

    const prophet = prophets.find((p) => p.id === id);
    if (!prophet) {
      return NextResponse.json({ error: "Prophet not found" }, { status: 404 });
    }

    let miraclesStructured: Miracle[] = [];
    try {
      const miraclesData = JSON.parse(miraclesRaw) as { prophets?: Record<string, Miracle[]> };
      const alias = id === "muhammad" ? "prophet-muhammad" : id;
      miraclesStructured = miraclesData.prophets?.[id] ?? miraclesData.prophets?.[alias] ?? [];
    } catch {
      // miracles.json parse error - use fallback
    }

    const response = {
      ...prophet,
      miracles_structured: miraclesStructured.length > 0 ? miraclesStructured : undefined,
    };

    const needsSalawat =
      id === "prophet-muhammad" || id === "muhammad";
    const payload = needsSalawat
      ? mapDeepStrings(response, honorProphetMuhammadFull)
      : response;

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[API] /api/prophet/[id]:", err);
    return NextResponse.json({ error: "Failed to load prophet" }, { status: 500 });
  }
}
