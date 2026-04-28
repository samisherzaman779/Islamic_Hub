/**
 * Prophets Timeline API
 * GET /api/prophets/timeline — returns all prophets with events for timeline view
 */

import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PROPHETS_LIST } from "@/lib/data/prophets-list";

const PROPHETS_PATH = join(process.cwd(), "data", "processed", "prophets.json");

interface ProphetEvent {
  id?: string;
  title?: string;
  description?: string;
  type?: string;
  location?: string;
  relatedEntities?: string[];
  quranRef?: { surah: number; ayah: number };
}

interface ProphetTimelineItem {
  id: string;
  name: string;
  arabic: string;
  order: number;
  era?: string;
  approximate?: string;
  qawm?: string;
  events: Array<{
    id: string;
    title: string;
    description?: string;
    type?: string;
    location?: string;
    quranRef?: { surah: number; ayah: number };
  }>;
}

function normalizeEvent(e: string | ProphetEvent, index: number): ProphetTimelineItem["events"][0] {
  if (typeof e === "string") {
    return { id: `ev-${index}`, title: e };
  }
  return {
    id: e.id ?? `ev-${index}`,
    title: e.title ?? "Event",
    description: e.description,
    type: e.type,
    location: e.location,
    quranRef: e.quranRef,
  };
}

export async function GET() {
  try {
    const raw = await readFile(PROPHETS_PATH, "utf-8");
    const prophets = JSON.parse(raw) as Array<{
      id: string;
      name: string;
      arabic: string;
      key_events?: (string | ProphetEvent)[];
      timeline?: { era?: string; approximate?: string };
      qawm?: string;
    }>;

    const baseList = PROPHETS_LIST;
    const orderMap = new Map(baseList.map((p, i) => [p.id, p.order ?? i + 1]));

    const items: ProphetTimelineItem[] = prophets.map((p) => {
      const order = orderMap.get(p.id) ?? 999;
      const rawEvents = p.key_events ?? [];
      const events = rawEvents.map((e, i) => normalizeEvent(e, i));
      return {
        id: p.id,
        name: p.name,
        arabic: p.arabic,
        order,
        era: p.timeline?.era,
        approximate: p.timeline?.approximate,
        qawm: p.qawm,
        events,
      };
    });

    items.sort((a, b) => a.order - b.order);

    return NextResponse.json({ prophets: items });
  } catch (err) {
    console.error("[API] /api/prophets/timeline:", err);
    return NextResponse.json({ error: "Failed to load prophets timeline" }, { status: 500 });
  }
}
