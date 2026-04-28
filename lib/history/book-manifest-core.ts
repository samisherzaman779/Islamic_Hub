/**
 * Tareekh book manifest — pure helpers (no Node built-ins). Safe to import from Client Components.
 */

import type { BookManifest, BookNode } from "@/types/history-book";

export function buildChildrenMap(manifest: BookManifest): Map<string | null, BookNode[]> {
  const m = new Map<string | null, BookNode[]>();
  for (const n of manifest.nodes) {
    const k = n.parentId;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(n);
  }
  for (const list of m.values()) {
    list.sort((a, b) => a.order - b.order);
  }
  return m;
}

function collectReadableDfs(
  byParent: Map<string | null, BookNode[]>,
  out: string[],
  id: string | null
): void {
  const kids = byParent.get(id) ?? [];
  for (const n of kids) {
    if (n.isReadable !== false) {
      if (n.segment !== "group") out.push(n.id);
    }
    collectReadableDfs(byParent, out, n.id);
  }
}

/** Depth-first pre-order, only nodes where `isReadable` is not false. */
export function getReadableNodeOrder(manifest: BookManifest): string[] {
  const by = buildChildrenMap(manifest);
  const readableIds: string[] = [];
  collectReadableDfs(by, readableIds, null);
  return readableIds;
}

function neighborsFromOrder(
  ids: string[],
  id: string
): { prev: string | null; next: string | null } {
  const i = ids.indexOf(id);
  if (i < 0) return { prev: null, next: null };
  return {
    prev: i > 0 ? ids[i - 1]! : null,
    next: i < ids.length - 1 ? ids[i + 1]! : null,
  };
}

export function getBookNeighborsFromManifest(
  manifest: BookManifest,
  id: string
): { prev: string | null; next: string | null } {
  const order = getReadableNodeOrder(manifest);
  return neighborsFromOrder(order, id);
}

export function toReaderPath(nodeId: string): string {
  return `/history/read/${encodeURIComponent(nodeId)}`;
}

export type TocItem = { node: BookNode; children: TocItem[] };

export function getTocTree(manifest: BookManifest): TocItem[] {
  const by = buildChildrenMap(manifest);
  const build = (parent: string | null): TocItem[] =>
    (by.get(parent) ?? []).map((node) => ({
      node,
      children: build(node.id),
    }));
  return build(null);
}

export function getReadingPathSet(manifest: BookManifest, leafId: string): Set<string> {
  const s = new Set<string>();
  let cur: string | null = leafId;
  while (cur) {
    s.add(cur);
    const n = manifest.nodes.find((x) => x.id === cur);
    cur = n?.parentId ?? null;
  }
  return s;
}

export function getFirstReadableDescendantId(
  manifest: BookManifest,
  rootId: string
): string | null {
  const by = buildChildrenMap(manifest);
  const walk = (id: string): string | null => {
    const n = manifest.nodes.find((x) => x.id === id);
    if (!n) return null;
    if (n.isReadable !== false && n.segment !== "group") return n.id;
    for (const ch of by.get(id) ?? []) {
      const found = walk(ch.id);
      if (found) return found;
    }
    return null;
  };
  return walk(rootId);
}

export function getFirstReadableIdForSourceEntryFromManifest(
  manifest: BookManifest,
  caliphId: string
): string | null {
  const order = getReadableNodeOrder(manifest);
  for (const id of order) {
    const n = manifest.nodes.find((x) => x.id === id);
    if (n?.sourceEntryId === caliphId) return id;
  }
  return null;
}

export function getDefaultReadableStartIdFromManifest(manifest: BookManifest): string | null {
  const order = getReadableNodeOrder(manifest);
  if (order.length === 0) return null;
  if (order[0] === "intro" && order.length > 1) return order[1] ?? null;
  return order[0] ?? null;
}
