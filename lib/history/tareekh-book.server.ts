import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { TareekhBookIndex } from "@/types/tareekh-book";

const BOOK_DIR = join(process.cwd(), "data", "history", "tareekh-ul-khulafa");
const INDEX_FILE = join(BOOK_DIR, "index.json");

let indexCache: TareekhBookIndex | null = null;

/** Matches structured chapter folder (`*.json`) — scripts / preprocess read paths separately */
export function getTareekhBookDir(): string {
  return BOOK_DIR;
}

export async function loadTareekhBookIndex(): Promise<TareekhBookIndex> {
  if (indexCache) return indexCache;
  const raw = await readFile(INDEX_FILE, "utf-8");
  const data = JSON.parse(raw) as TareekhBookIndex;
  if (!data?.chapters || !Array.isArray(data.chapters)) {
    throw new Error("Invalid tareekh book index");
  }
  data.chapters = [...data.chapters].sort((a, b) => a.order - b.order);
  indexCache = data;
  return data;
}

export function clearTareekhBookCache(): void {
  indexCache = null;
}
