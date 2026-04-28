#!/usr/bin/env node
/**
 * Hadith Topic Extraction
 * Extracts topic nodes and connects hadith to topics via keyword matching.
 * Links narrators from arabic text when possible.
 *
 * Usage: npx tsx scripts/extract-topics-hadith.ts
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const HADITH_PATH = join(ROOT, "data", "raw", "hadith.json");
const NODES_PATH = join(ROOT, "data", "knowledge-graph", "nodes.json");
const EDGES_PATH = join(ROOT, "data", "knowledge-graph", "edges.json");

const TOPICS: Array<{ id: string; name: string; keywords: string[] }> = [
  { id: "topic-charity-hadith", name: "Charity", keywords: ["charity", "sadaqah", "give", "alms", "poor"] },
  { id: "topic-prayer-hadith", name: "Prayer", keywords: ["prayer", "salah", "worship", "prostrate"] },
  { id: "topic-intention", name: "Intention", keywords: ["intention", "niyyah", "deeds", "reward"] },
  { id: "topic-knowledge", name: "Knowledge", keywords: ["knowledge", "learn", "scholar", "ilm"] },
];

async function main() {
  console.log("Hadith Topic Extraction\n");

  let hadith: Array<{ reference?: string; english_translation?: string }> = [];
  try {
    const raw = await readFile(HADITH_PATH, "utf-8");
    hadith = JSON.parse(raw);
  } catch (err) {
    console.warn("[SKIP] Hadith:", (err as Error).message);
    return;
  }

  const topicNodes = TOPICS.map((t) => ({
    id: t.id,
    type: "topic" as const,
    name: t.name,
  }));

  const edges: Array<{ source: string; relation: string; target: string }> = [];

  for (const topic of TOPICS) {
    let count = 0;
    for (let i = 0; i < Math.min(hadith.length, 500); i++) {
      const h = hadith[i];
      const txt = ((h as { english_translation?: string }).english_translation ?? "").toLowerCase();
      if (topic.keywords.some((k) => txt.includes(k))) {
        const hadithId = `hadith-${(h as { reference?: string }).reference ?? i}`.replace(/[^a-z0-9-]/gi, "-");
        edges.push({ source: topic.id, relation: "theme_of", target: hadithId });
        count++;
        if (count >= 15) break;
      }
    }
  }

  let nodes: Array<{ id: string; type: string; name: string }> = [];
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
  const newEdges = edges.filter((e) => {
    if (!existingIds.has(e.source) && !topicNodes.some((t) => t.id === e.source)) return false;
    if (!existingIds.has(e.target)) {
      nodes.push({ id: e.target, type: "hadith", name: e.target });
      existingIds.add(e.target);
    }
    return true;
  });
  existingEdges.push(...newEdges);

  await writeFile(NODES_PATH, JSON.stringify(nodes, null, 2), "utf-8");
  await writeFile(EDGES_PATH, JSON.stringify(existingEdges, null, 2), "utf-8");

  console.log(`[OK] Added ${topicNodes.length} topic nodes, ${newEdges.length} topic-hadith edges`);
}

main().catch(console.error);
