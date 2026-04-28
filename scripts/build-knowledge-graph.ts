#!/usr/bin/env node
/**
 * Islamic Knowledge Graph Builder
 *
 * Loads sahaba, ahl-al-bayt, and creates nodes + edges.
 * Output: data/knowledge-graph/nodes.json, edges.json
 *
 * Usage: npx tsx scripts/build-knowledge-graph.ts
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { GraphNode, GraphEdge } from "../types/knowledge-graph";

const ROOT = process.cwd();
const OUTPUT_DIR = join(ROOT, "data", "knowledge-graph");
const NODES_PATH = join(OUTPUT_DIR, "nodes.json");
const EDGES_PATH = join(OUTPUT_DIR, "edges.json");

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main(): Promise<void> {
  console.log("Islamic Knowledge Graph Builder\n");

  const nodesMap = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const nameToId = new Map<string, string>();

  function addNode(id: string, type: GraphNode["type"], name: string, arabic?: string, href?: string) {
    if (nodesMap.has(id)) return;
    nodesMap.set(id, { id, type, name, arabic, href });
    nameToId.set(id, id);
    nameToId.set(name.toLowerCase(), id);
    nameToId.set(slugify(name), id);
  }

  function addEdge(source: string, relation: string, target: string) {
    if (nodesMap.has(source) && nodesMap.has(target)) {
      edges.push({ source, relation, target });
    }
  }

  function resolveTarget(name: string): string {
    return nameToId.get(name.toLowerCase()) ?? nameToId.get(slugify(name)) ?? slugify(name);
  }

  // 1. Load Prophets (Anbiya) first — before Ahl al-Bayt so prophet-muhammad gets type prophet
  try {
    const prophetsRaw = await readFile(join(ROOT, "data", "processed", "prophets.json"), "utf-8");
    const prophets = JSON.parse(prophetsRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      quran_mentions: Array<{ surah: number; ayah: number }>;
    }>;

    for (const p of prophets) {
      addNode(p.id, "prophet", p.name, p.arabic, `/entity/${p.id}`);
    }

    for (const p of prophets) {
      for (const q of p.quran_mentions ?? []) {
        const qid = `quran-${q.surah}-${q.ayah}`;
        addNode(qid, "quran", `Surah ${q.surah}:${q.ayah}`, undefined, `/quran/surah/${q.surah}`);
        addEdge(p.id, "mentioned_in", qid);
      }
    }

    // Load prophet relations (family, qawm, locations)
    try {
      const relRaw = await readFile(join(ROOT, "data", "processed", "prophet-relations.json"), "utf-8");
      const rels = JSON.parse(relRaw) as Array<{ source: string; target: string; relation: string }>;
      for (const r of rels) {
        if (r.relation === "child_of" && nodesMap.has(r.source) && nodesMap.has(r.target)) {
          addEdge(r.source, r.relation, r.target);
        } else if (r.relation === "sibling_of" && nodesMap.has(r.source) && nodesMap.has(r.target)) {
          addEdge(r.source, r.relation, r.target);
        } else if (r.relation === "shared_event_with" && nodesMap.has(r.source) && nodesMap.has(r.target)) {
          addEdge(r.source, r.relation, r.target);
        } else if (r.relation === "co_mentioned_in_quran" && nodesMap.has(r.source) && nodesMap.has(r.target)) {
          addEdge(r.source, r.relation, r.target);
        } else if (r.relation === "sent_to" && nodesMap.has(r.source)) {
          addNode(r.target, "topic", r.target.replace(/^qawm-/, "").replace(/-/g, " "));
          addEdge(r.source, r.relation, r.target);
        } else if (r.relation === "associated_with" && nodesMap.has(r.source)) {
          const locName = r.target.replace(/^location-/, "").replace(/-/g, " ");
          addNode(r.target, "location", locName);
          addEdge(r.source, r.relation, r.target);
        }
      }
    } catch {
      // prophet-relations may not exist
    }
    console.log(`Loaded ${prophets.length} Prophets`);
  } catch (err) {
    console.warn("[SKIP] Prophets (run ingest:prophets first):", (err as Error).message);
  }

  // 1b. Load Miracles (Mu'jizat) — Prophet → performed → Miracle, Miracle → mentioned_in → Quran
  try {
    const miraclesRaw = await readFile(join(ROOT, "data", "prophets", "miracles.json"), "utf-8");
    const miraclesData = JSON.parse(miraclesRaw) as {
      prophets?: Record<string, Array<{ id: string; title: string; quran_reference: string | null }>>;
    };
    const prophetsMiracles = miraclesData.prophets ?? {};
    let miracleCount = 0;
    for (const [prophetId, miracles] of Object.entries(prophetsMiracles)) {
      if (!nodesMap.has(prophetId)) continue;
      for (const m of miracles) {
        const mid = `miracle-${m.id}`;
        addNode(mid, "miracle", m.title, undefined, `/entity/${prophetId}?tab=miracles`);
        addEdge(prophetId, "performed", mid);
        miracleCount++;
        if (m.quran_reference) {
          const parts = m.quran_reference.split(":");
          const surah = parseInt(parts[0] ?? "0", 10);
          const ayahPart = parts[1]?.split("-")[0];
          const ayah = ayahPart ? parseInt(ayahPart, 10) : 1;
          if (surah > 0) {
            const qid = `quran-${surah}-${ayah}`;
            addNode(qid, "quran", `Surah ${surah}:${ayah}`, undefined, `/quran/surah/${surah}`);
            addEdge(mid, "mentioned_in", qid);
          }
        }
      }
    }
    if (miracleCount > 0) console.log(`Loaded ${miracleCount} Miracles`);
  } catch (err) {
    console.warn("[SKIP] Miracles:", (err as Error).message);
  }

  // 2. Load Ahl al-Bayt (prophet-muhammad already exists as prophet, will skip addNode)
  try {
    const ahlRaw = await readFile(join(ROOT, "data", "ahl-al-bayt", "ahl-al-bayt.json"), "utf-8");
    const ahl = JSON.parse(ahlRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      parents?: { father: string; mother: string };
      spouse?: string;
      children?: string[];
      related_quran?: Array<{ surah: number; ayah: number }>;
    }>;

    for (const p of ahl) {
      if (!nodesMap.has(p.id)) {
        addNode(p.id, "ahl_al_bayt", p.name, p.arabic, `/ahl-al-bayt/${p.id}`);
      }
      if (p.id === "prophet-muhammad") {
        nameToId.set("muhammad", p.id);
        nameToId.set("محمد", p.id);
      }
    }

    for (const p of ahl) {
      if (p.parents?.father) {
        const fid = resolveTarget(p.parents.father);
        addNode(fid, "ahl_al_bayt", p.parents.father);
        addEdge(p.id, "child_of", fid);
      }
      if (p.parents?.mother) {
        const mid = resolveTarget(p.parents.mother);
        addNode(mid, "ahl_al_bayt", p.parents.mother);
        addEdge(p.id, "child_of", mid);
      }
      if (p.spouse) {
        const sid = resolveTarget(p.spouse);
        addNode(sid, "ahl_al_bayt", p.spouse);
        addEdge(p.id, "spouse_of", sid);
      }
      for (const c of p.children ?? []) {
        const cid = resolveTarget(c);
        addNode(cid, "ahl_al_bayt", c);
        addEdge(p.id, "parent_of", cid);
      }
      for (const q of p.related_quran ?? []) {
        const qid = `quran-${q.surah}-${q.ayah}`;
        addNode(qid, "quran", `Surah ${q.surah}:${q.ayah}`, undefined, `/quran/surah/${q.surah}`);
        addEdge(p.id, "mentioned_in", qid);
      }
    }
    console.log(`Loaded ${ahl.length} Ahl al-Bayt`);
  } catch (err) {
    console.warn("[SKIP] Ahl al-Bayt:", (err as Error).message);
  }

  // 3. Load Sahaba (hadith narrators as type "hadith" for graph filters / Explore cards)
  try {
    const sahabaRaw = await readFile(join(ROOT, "data", "sahaba", "sahaba.json"), "utf-8");
    const sahaba = JSON.parse(sahabaRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      category?: string;
      battles?: string[];
      relations?: Record<string, string | string[]>;
    }>;

    for (const s of sahaba) {
      const nodeType: GraphNode["type"] =
        s.category === "narrator" ? "hadith" : "sahabi";
      addNode(s.id, nodeType, s.name, s.arabic, `/sahaba/${s.id}`);
    }

    for (const s of sahaba) {
      for (const b of s.battles ?? []) {
        const battleId = `battle-${slugify(b)}`;
        addNode(battleId, "battle", b);
        addEdge(s.id, "participated_in", battleId);
      }

      const rel = s.relations ?? {};
      const relToTarget = (v: string | string[]): string[] =>
        Array.isArray(v) ? v : [v];

      for (const [key, val] of Object.entries(rel)) {
        for (const name of relToTarget(val)) {
          const targetId = resolveTarget(name);
          if (targetId.length < 2) continue;
          if (!nodesMap.has(targetId)) addNode(targetId, "sahabi", name);
          addEdge(s.id, key.replace(/_/g, " "), targetId);
        }
      }
    }
    console.log(`Loaded ${sahaba.length} Sahaba`);
  } catch (err) {
    console.warn("[SKIP] Sahaba:", (err as Error).message);
  }

  // 3b. Classical Islamic scholars (post-Prophetic compilers & jurists) — type "scholar"
  try {
    const scholarsRaw = await readFile(
      join(ROOT, "data", "knowledge-graph", "islamic-scholars.json"),
      "utf-8"
    );
    const scholars = JSON.parse(scholarsRaw) as Array<{
      id: string;
      name: string;
      arabic: string;
      href?: string;
    }>;
    const prophetId = "prophet-muhammad";
    for (const sch of scholars) {
      addNode(sch.id, "scholar", sch.name, sch.arabic, sch.href);
      if (nodesMap.has(prophetId)) {
        addEdge(sch.id, "preserves_tradition_of", prophetId);
      }
    }
    if (scholars.length > 0) console.log(`Loaded ${scholars.length} Islamic scholars`);
  } catch (err) {
    console.warn("[SKIP] Islamic scholars:", (err as Error).message);
  }

  // 3. Cross-link Prophet & key figures
  const prophetId = "prophet-muhammad";
  if (nodesMap.has(prophetId)) {
    for (const [id, n] of nodesMap) {
      if ((n.type === "sahabi" || n.type === "hadith") && id !== prophetId) {
        addEdge(id, "companion_of", prophetId);
      }
    }
  }

  // 4. Add locations
  const locations = [
    { id: "makkah", name: "Makkah", arabic: "مكة" },
    { id: "madinah", name: "Madinah", arabic: "المدينة" },
    { id: "kufa", name: "Kufa", arabic: "الكوفة" },
    { id: "najaf", name: "Najaf", arabic: "النجف" },
  ];
  for (const loc of locations) {
    addNode(loc.id, "location", loc.name, loc.arabic);
  }

  const nodes = Array.from(nodesMap.values());

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(NODES_PATH, JSON.stringify(nodes, null, 2), "utf-8");
  await writeFile(EDGES_PATH, JSON.stringify(edges, null, 2), "utf-8");

  console.log(`[OK] ${nodes.length} nodes, ${edges.length} edges`);
  console.log(`[OK] Saved to ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
