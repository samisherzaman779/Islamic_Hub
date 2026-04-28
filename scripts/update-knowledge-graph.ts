#!/usr/bin/env node
/**
 * Update Knowledge Graph
 * Rebuilds graph, optionally runs topic extraction.
 *
 * Usage: npx tsx scripts/update-knowledge-graph.ts [--topics]
 */

import { spawn } from "node:child_process";
import { join } from "node:path";

const ROOT = process.cwd();
const SCRIPTS = join(ROOT, "scripts");
const includeTopics = process.argv.includes("--topics");

async function run(script: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["tsx", script], {
      cwd: ROOT,
      stdio: "inherit",
      shell: true,
    });
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`Exit ${code}`))));
  });
}

async function main() {
  console.log("Islamic Knowledge Graph Update\n");

  await run(join(SCRIPTS, "ingest-prophets.ts"));
  await run(join(SCRIPTS, "build-knowledge-graph.ts"));
  if (includeTopics) {
    await run(join(SCRIPTS, "extract-topics-quran.ts"));
    await run(join(SCRIPTS, "extract-topics-hadith.ts"));
  }

  console.log("\n[OK] Graph update complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
