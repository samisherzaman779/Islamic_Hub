/**
 * Sahaba Karam data loader
 * Used for static pages and search integration
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Sahabi } from "@/types/sahaba";

const DATA_PATH = join(process.cwd(), "data", "sahaba", "sahaba.json");

export async function getAllSahaba(): Promise<Sahabi[]> {
  const raw = await readFile(DATA_PATH, "utf-8");
  const data = JSON.parse(raw);
  return Array.isArray(data) ? data : [];
}

export async function getSahabiById(id: string): Promise<Sahabi | null> {
  const all = await getAllSahaba();
  return all.find((s) => s.id === id) ?? null;
}

export async function getSahabiIds(): Promise<string[]> {
  const all = await getAllSahaba();
  return all.map((s) => s.id);
}

export async function getSahabaByCategory(
  category: Sahabi["category"]
): Promise<Sahabi[]> {
  const all = await getAllSahaba();
  return category ? all.filter((s) => s.category === category) : all;
}
