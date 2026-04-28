import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { RawHistoryEntry } from "@/types/schema";

const DATA_FILE = join(process.cwd(), "data", "raw", "history", "tarikh-al-khulafa.json");

let mem: { data: RawHistoryEntry[]; at: number } | null = null;
const MEM_TTL_MS = 5 * 60 * 1000;

export async function loadHistoryRawEntries(): Promise<RawHistoryEntry[]> {
  const now = Date.now();
  if (mem && now - mem.at < MEM_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = await readFile(DATA_FILE, "utf-8");
    const data = JSON.parse(raw) as unknown;
    const arr = Array.isArray(data) ? data : [];
    mem = { data: arr as RawHistoryEntry[], at: now };
    return mem.data;
  } catch {
    mem = { data: [], at: now };
    return mem.data;
  }
}

export async function getHistoryById(id: string): Promise<RawHistoryEntry | null> {
  const entries = await loadHistoryRawEntries();
  return entries.find((e) => e.id === id) ?? null;
}
