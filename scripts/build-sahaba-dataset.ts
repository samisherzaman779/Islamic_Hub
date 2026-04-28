#!/usr/bin/env node
/**
 * Sahaba Karam Dataset Builder
 *
 * Builds and validates data/sahaba/sahaba.json from structured references.
 * References: Al-Isabah, Usud al-Ghabah, Siyar A'lam al-Nubala, Hayat al-Sahaba
 *
 * Usage: npx tsx scripts/build-sahaba-dataset.ts
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Sahabi } from "../types/sahaba";

const ROOT = process.cwd();
const DATA_DIR = join(ROOT, "data", "sahaba");
const OUTPUT_FILE = join(DATA_DIR, "sahaba.json");

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeId(sahabi: Sahabi): string {
  if (sahabi.id && /^[a-z0-9-]+$/.test(sahabi.id)) return sahabi.id;
  return slugify(sahabi.name);
}

function validateSahabi(s: unknown): s is Sahabi {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.arabic === "string" &&
    typeof o.role === "string" &&
    Array.isArray(o.known_for) &&
    typeof o.biography === "string"
  );
}

async function main(): Promise<void> {
  console.log("Sahaba Karam Dataset Builder\n");

  let sahaba: Sahabi[];
  try {
    const raw = await readFile(OUTPUT_FILE, "utf-8");
    sahaba = JSON.parse(raw);
    if (!Array.isArray(sahaba)) {
      throw new Error("Expected array");
    }
    console.log(`Loaded ${sahaba.length} existing entries`);
  } catch {
    console.log("No existing dataset found. Starting fresh.");
    sahaba = [];
  }

  const seen = new Set<string>();
  const normalized = sahaba
    .filter((s) => {
      if (!validateSahabi(s)) {
        console.warn(`[SKIP] Invalid entry: ${(s as { name?: string })?.name ?? s}`);
        return false;
      }
      return true;
    })
    .map((s) => {
      const id = normalizeId(s);
      if (seen.has(id)) {
        console.warn(`[DUP] Duplicate ID: ${id} (${s.name})`);
      }
      seen.add(id);
      return { ...s, id };
    });

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    OUTPUT_FILE,
    JSON.stringify(normalized, null, 2),
    "utf-8"
  );

  console.log(`[OK] Saved ${normalized.length} Sahaba to ${OUTPUT_FILE}`);
  console.log("Next: npm run build (or dev) to view /sahaba");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
