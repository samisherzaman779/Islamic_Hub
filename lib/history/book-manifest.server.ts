/**
 * Tareekh book manifest — file I/O. Import only from Server Components, Route Handlers, or `server-only` files.
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { BookManifest, BookNode } from "@/types/history-book";
import {
  getBookNeighborsFromManifest,
  getDefaultReadableStartIdFromManifest,
  getFirstReadableIdForSourceEntryFromManifest,
} from "./book-manifest-core";

const MANIFEST_FILE = join(process.cwd(), "data", "raw", "history", "tareekh-book-manifest.json");

let mem: { data: BookManifest; at: number } | null = null;
const MEM_TTL_MS = 5 * 60 * 1000;

export async function loadBookManifest(): Promise<BookManifest> {
  const now = Date.now();
  if (mem && now - mem.at < MEM_TTL_MS) {
    return mem.data;
  }
  try {
    const raw = await readFile(MANIFEST_FILE, "utf-8");
    const data = JSON.parse(raw) as BookManifest;
    if (!data?.nodes || !Array.isArray(data.nodes)) {
      mem = { data: { version: 1, bookId: "tareekh-ul-khulafa", title: "Tareekh al-Khulafa", nodes: [] }, at: now };
    } else {
      mem = { data, at: now };
    }
  } catch {
    mem = { data: { version: 1, bookId: "tareekh-ul-khulafa", title: "Tareekh al-Khulafa", nodes: [] }, at: now };
  }
  return mem.data;
}

export async function getBookNode(id: string): Promise<BookNode | null> {
  const m = await loadBookManifest();
  return m.nodes.find((n) => n.id === id) ?? null;
}

export async function getBookNeighbors(
  id: string
): Promise<{ prev: string | null; next: string | null }> {
  const m = await loadBookManifest();
  return getBookNeighborsFromManifest(m, id);
}

export async function getDefaultReadableStartId(): Promise<string | null> {
  const m = await loadBookManifest();
  return getDefaultReadableStartIdFromManifest(m);
}

export async function getFirstReadableIdForSourceEntry(
  caliphId: string
): Promise<string | null> {
  const m = await loadBookManifest();
  return getFirstReadableIdForSourceEntryFromManifest(m, caliphId);
}
