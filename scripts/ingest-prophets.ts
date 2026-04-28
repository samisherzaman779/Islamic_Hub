#!/usr/bin/env node
/**
 * Prophets (Anbiya) Ingestion Pipeline v2
 *
 * 1. Load prophets list
 * 2. Use curated quran-prophet-index.json (replaces keyword search)
 * 3. Load manual curated data (structured events, sources)
 * 4. Merge auto + manual
 * 5. Build relations (family, qawm, locations, sibling, co-mentioned)
 * 6. Output: data/processed/prophets.json, data/processed/prophet-relations.json
 *
 * Usage: npx tsx scripts/ingest-prophets.ts
 */

import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { PROPHETS_LIST, type ProphetBase } from "../lib/data/prophets-list";
import type { ProphetEvent, ProphetSources } from "../types/prophets";

const ROOT = process.cwd();
const QURAN_INDEX = join(ROOT, "data", "quran-prophet-index.json");
const RAW_QURAN = join(ROOT, "data", "raw", "quran.json");
const MANUAL_DIR = join(ROOT, "data", "manual", "prophets");
const PROCESSED_DIR = join(ROOT, "data", "processed");
const PROPHETS_OUT = join(PROCESSED_DIR, "prophets.json");
const RELATIONS_OUT = join(PROCESSED_DIR, "prophet-relations.json");

interface RawAyah {
  surah: number;
  ayah: number;
  arabic: string;
  urdu_translation?: string;
  english_translation?: string;
}

interface ProphetManual {
  id: string;
  summary?: string;
  key_events?: (string | ProphetEvent)[];
  miracles?: string[];
  qawm?: string;
  locations?: string[];
  timeline?: { era?: string; approximate?: string };
  sources?: ProphetSources;
  ai_insights?: { summary?: string; key_insights?: string[]; relationship_explanations?: string[] };
}

interface ProphetProcessed {
  id: string;
  name: string;
  arabic: string;
  summary?: string;
  key_events?: ProphetEvent[];
  miracles?: string[];
  qawm?: string;
  locations?: string[];
  timeline?: { era?: string; approximate?: string };
  quran_mentions: Array<{ surah: number; ayah: number; arabic?: string }>;
  sources?: ProphetSources;
  ai_insights?: { summary?: string; key_insights?: string[]; relationship_explanations?: string[] };
}

interface ProphetRelation {
  source: string;
  target: string;
  relation: string;
}

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

async function loadQuranIndex(): Promise<Record<string, Array<{ surah: number; ayah: number }>>> {
  try {
    const raw = await readFile(QURAN_INDEX, "utf-8");
    return JSON.parse(raw) as Record<string, Array<{ surah: number; ayah: number }>>;
  } catch (err) {
    console.warn("[SKIP] Quran prophet index:", (err as Error).message);
    return {};
  }
}

async function loadRawQuran(): Promise<RawAyah[]> {
  try {
    const raw = await readFile(RAW_QURAN, "utf-8");
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : data.ayahs ?? data.quran ?? [];
  } catch (err) {
    console.warn("[SKIP] Raw Quran:", (err as Error).message);
    return [];
  }
}

function getAyahByRef(ayahs: RawAyah[], surah: number, ayah: number): RawAyah | undefined {
  return ayahs.find((a) => a.surah === surah && a.ayah === ayah);
}

async function loadManualProphet(id: string): Promise<ProphetManual | null> {
  const aliases: Record<string, string> = {
    "prophet-muhammad": "muhammad",
  };
  const fileId = aliases[id] ?? id;
  try {
    const path = join(MANUAL_DIR, `${fileId}.json`);
    const raw = await readFile(path, "utf-8");
    return JSON.parse(raw) as ProphetManual;
  } catch {
    return null;
  }
}

async function loadAllManual(): Promise<Map<string, ProphetManual>> {
  const map = new Map<string, ProphetManual>();
  try {
    const files = await readdir(MANUAL_DIR);
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      const id = f.replace(/\.json$/, "");
      const m = await loadManualProphet(id);
      if (m && m.id) map.set(m.id, m);
      else if (m) map.set(id, m);
    }
  } catch {
    // directory may not exist
  }
  return map;
}

function normalizeEvents(events: (string | ProphetEvent)[] | undefined): ProphetEvent[] {
  if (!events?.length) return [];
  return events.map((e) => {
    if (typeof e === "string") return { id: slugify(e), title: e, type: "other" as const };
    return e;
  });
}

function buildRelations(
  prophets: ProphetProcessed[],
  baseList: ProphetBase[]
): ProphetRelation[] {
  const relations: ProphetRelation[] = [];
  const baseById = new Map(baseList.map((p) => [p.id, p]));
  const prophetIds = new Set(prophets.map((p) => p.id));

  // Family: child_of
  for (const p of prophets) {
    const base = baseById.get(p.id);
    const fatherId = base?.fatherId;
    if (fatherId && prophetIds.has(fatherId)) {
      relations.push({ source: p.id, target: fatherId, relation: "child_of" });
    }
  }

  // Sibling: same father
  const byFather = new Map<string, string[]>();
  for (const p of prophets) {
    const base = baseById.get(p.id);
    const fatherId = base?.fatherId;
    if (fatherId && prophetIds.has(fatherId)) {
      const siblings = byFather.get(fatherId) ?? [];
      siblings.push(p.id);
      byFather.set(fatherId, siblings);
    }
  }
  for (const siblings of byFather.values()) {
    for (let i = 0; i < siblings.length; i++) {
      for (let j = i + 1; j < siblings.length; j++) {
        relations.push({ source: siblings[i]!, target: siblings[j]!, relation: "sibling_of" });
      }
    }
  }

  // Shared events: from key_events relatedEntities
  const coMentionedByEvent = new Set<string>();
  for (const p of prophets) {
    for (const e of p.key_events ?? []) {
      for (const ref of e.relatedEntities ?? []) {
        const refId = ref.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
        if (prophetIds.has(refId)) {
          const pair = [p.id, refId].sort().join("--");
          if (!coMentionedByEvent.has(pair)) {
            coMentionedByEvent.add(pair);
            relations.push({ source: p.id, target: refId, relation: "shared_event_with" });
          }
        }
      }
    }
  }

  // Co-mentioned in Quran: prophets in same surah
  const ayahByProphet = new Map<string, Set<string>>();
  for (const p of prophets) {
    const set = new Set<string>();
    for (const m of p.quran_mentions) {
      set.add(`${m.surah}:${m.ayah}`);
    }
    ayahByProphet.set(p.id, set);
  }
  for (let i = 0; i < prophets.length; i++) {
    for (let j = i + 1; j < prophets.length; j++) {
      const a = prophets[i]!;
      const b = prophets[j]!;
      const setA = ayahByProphet.get(a.id)!;
      const setB = ayahByProphet.get(b.id)!;
      for (const ref of setA) {
        if (setB.has(ref)) {
          relations.push({ source: a.id, target: b.id, relation: "co_mentioned_in_quran" });
          break;
        }
      }
    }
  }

  // Qawm, locations, mentioned_in
  for (const p of prophets) {
    if (p.qawm) {
      relations.push({ source: p.id, target: `qawm-${slugify(p.qawm)}`, relation: "sent_to" });
    }
    for (const loc of p.locations ?? []) {
      if (loc) {
        relations.push({ source: p.id, target: `location-${slugify(loc)}`, relation: "associated_with" });
      }
    }
    for (const m of p.quran_mentions) {
      relations.push({ source: p.id, target: `quran-${m.surah}-${m.ayah}`, relation: "mentioned_in" });
    }
  }

  return relations;
}

async function main(): Promise<void> {
  console.log("Prophets (Anbiya) Ingestion Pipeline v2\n");

  const [quranIndex, ayahs, manualMap] = await Promise.all([
    loadQuranIndex(),
    loadRawQuran(),
    loadAllManual(),
  ]);

  console.log(`Loaded Quran index for ${Object.keys(quranIndex).length} prophets`);
  console.log(`Loaded ${ayahs.length} Quran ayahs`);
  console.log(`Loaded ${manualMap.size} manual prophet files`);

  const ayahByRef = new Map<string, RawAyah>();
  for (const a of ayahs) {
    ayahByRef.set(`${a.surah}:${a.ayah}`, a);
  }

  const prophets: ProphetProcessed[] = [];

  for (const base of PROPHETS_LIST) {
    const indexRefs = quranIndex[base.id] ?? [];
    const quranMentions = indexRefs.map((r) => {
      const ayah = ayahByRef.get(`${r.surah}:${r.ayah}`);
      return { surah: r.surah, ayah: r.ayah, arabic: ayah?.arabic };
    });

    const manual = manualMap.get(base.id);
    const keyEvents = normalizeEvents(manual?.key_events);

    const merged: ProphetProcessed = {
      id: base.id,
      name: base.name,
      arabic: base.arabic,
      quran_mentions: quranMentions,
      qawm: manual?.qawm ?? base.qawm,
      locations: manual?.locations ?? base.locations,
      summary: manual?.summary,
      key_events: keyEvents.length > 0 ? keyEvents : undefined,
      miracles: manual?.miracles,
      timeline: manual?.timeline,
      sources: manual?.sources ?? { quran: quranMentions.length > 0, hadith: null, tafsir: [] },
      ai_insights: manual?.ai_insights,
    };

    prophets.push(merged);
  }

  const relations = buildRelations(prophets, PROPHETS_LIST);

  await mkdir(PROCESSED_DIR, { recursive: true });
  await writeFile(PROPHETS_OUT, JSON.stringify(prophets, null, 2), "utf-8");
  await writeFile(RELATIONS_OUT, JSON.stringify(relations, null, 2), "utf-8");

  const withMentions = prophets.filter((p) => p.quran_mentions.length > 0).length;
  const withManual = prophets.filter((p) => p.summary).length;
  console.log(`[OK] ${prophets.length} prophets, ${withMentions} with Quran mentions, ${withManual} with manual data`);
  console.log(`[OK] ${relations.length} relations`);
  console.log(`[OK] Saved to ${PROPHETS_OUT}`);
  console.log(`[OK] Saved to ${RELATIONS_OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
