import type { BookManifest } from "../../types/history-book";

/**
 * Resolves a {@link BookManifest} node for RAG / citation hrefs to `/history/read/:nodeId`.
 */
export function getReaderPathForSourceSegment(
  manifest: BookManifest,
  sourceEntryId: string,
  segment: "summary" | "timeline" | "section",
  sectionIndex?: number
): { href: string; bookNodeId: string; sourcePage?: number } | null {
  const n = manifest.nodes.find((node) => {
    if (node.sourceEntryId !== sourceEntryId) return false;
    if (node.segment !== segment) return false;
    if (segment === "section") return (node.sectionIndex ?? 0) === (sectionIndex ?? 0);
    return true;
  });
  if (!n) return null;
  return {
    href: `/history/read/${encodeURIComponent(n.id)}`,
    bookNodeId: n.id,
    sourcePage: n.sourcePage,
  };
}
