#!/usr/bin/env node
/**
 * Quran Topic Extraction
 * Extracts topic nodes and connects ayahs to topics via keyword matching.
 * Output: appends to data/knowledge-graph/
 *
 * Usage: npx tsx scripts/extract-topics-quran.ts
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const QURAN_PATH = join(ROOT, "data", "raw", "quran.json");
const NODES_PATH = join(ROOT, "data", "knowledge-graph", "nodes.json");
const EDGES_PATH = join(ROOT, "data", "knowledge-graph", "edges.json");

const TOPICS: Array<{ id: string; name: string; keywords: string[] }> = [
  { id: "topic-justice", name: "Justice", keywords: ["justice", "just", "fair", "equity", "oppression", "wrong"] },
  { id: "topic-charity", name: "Charity", keywords: ["charity", "give", "alms", "poor", "needy", "spend"] },
  { id: "topic-prayer", name: "Prayer", keywords: ["prayer", "pray", "salah", "worship", "prostrate"] },
  { id: "topic-patience", name: "Patience", keywords: ["patience", "patient", "endure", "steadfast"] },
  { id: "topic-faith", name: "Faith", keywords: ["faith", "believe", "believers", "iman"] },
  { id: "topic-mercy", name: "Mercy", keywords: ["mercy", "merciful", "compassion", "forgive"] },
];

async function main() {
  console.log("Quran Topic Extraction\n");

  let quran: Array<{ surah: number; ayah: number; english_translation?: string }> = [];
  try {
    const raw = await readFile(QURAN_PATH, "utf-8");
    quran = JSON.parse(raw);
  } catch (err) {
    console.warn("[SKIP] Quran:", (err as Error).message);
    return;
  }

  const topicNodes = TOPICS.map((t) => ({
    id: t.id,
    type: "topic" as const,
    name: t.name,
  }));

  const edges: Array<{ source: string; relation: string; target: string }> = [];
  const text = (quran as Array<{ english_translation?: string }>).map((a) => (a.english_translation ?? "").toLowerCase()).join(" ");

  for (const topic of TOPICS) {
    const matches: string[] = [];
    for (const a of quran) {
      const txt = ((a as { english_translation?: string }).english_translation ?? "").toLowerCase();
      if (topic.keywords.some((k) => txt.includes(k))) {
        matches.push(`quran-${a.surah}-${a.ayah}`);
      }
    }
    for (const qid of [...new Set(matches)].slice(0, 20)) {
      edges.push({ source: topic.id, relation: "mentioned_in", target: qid });
    }
  }

  let nodes: Array<{ id: string; type: string; name: string; href?: string }> = [];
  let existingEdges: Array<{ source: string; relation: string; target: string }> = [];
  try {
    nodes = JSON.parse(await readFile(NODES_PATH, "utf-8"));
    existingEdges = JSON.parse(await readFile(EDGES_PATH, "utf-8"));
  } catch {
    console.warn("[SKIP] No existing graph");
  }

  const existingIds = new Set(nodes.map((n) => n.id));
  for (const n of topicNodes) {
    if (!existingIds.has(n.id)) {
      nodes.push(n);
      existingIds.add(n.id);
    }
  }
  for (const e of edges) {
    const qid = e.target;
    if (!existingIds.has(qid)) {
      const parts = qid.split("-");
      const surah = parseInt(parts[1], 10);
      const ayah = parseInt(parts[2], 10);
      if (!isNaN(surah) && !isNaN(ayah)) {
        nodes.push({
          id: qid,
          type: "quran",
          name: `Surah ${surah}:${ayah}`,
          href: `/quran/surah/${surah}`,
        });
        existingIds.add(qid);
      }
    }
  }
  const newEdges = edges.filter((e) => existingIds.has(e.source) && existingIds.has(e.target));
  existingEdges.push(...newEdges);

  const { writeFile } = await import("node:fs/promises");
  await writeFile(NODES_PATH, JSON.stringify(nodes, null, 2), "utf-8");
  await writeFile(EDGES_PATH, JSON.stringify(existingEdges, null, 2), "utf-8");

  console.log(`[OK] Added ${topicNodes.length} topic nodes, ${newEdges.length} topic-ayah edges`);
}

main().catch(console.error);
