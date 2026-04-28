/**
 * Ahl-al-Bayt data loader
 * Used for static pages and future AI integration
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AhlAlBaytPerson } from "@/types/ahl-al-bayt";

const DATA_PATH = join(process.cwd(), "data", "ahl-al-bayt", "ahl-al-bayt.json");

export async function getAllAhlAlBayt(): Promise<AhlAlBaytPerson[]> {
  const raw = await readFile(DATA_PATH, "utf-8");
  const data = JSON.parse(raw);
  return Array.isArray(data) ? data : [];
}

export async function getAhlAlBaytById(id: string): Promise<AhlAlBaytPerson | null> {
  const all = await getAllAhlAlBayt();
  return all.find((p) => p.id === id) ?? null;
}

export async function getAhlAlBaytIds(): Promise<string[]> {
  const all = await getAllAhlAlBayt();
  return all.map((p) => p.id);
}
