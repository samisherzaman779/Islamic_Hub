import type { GraphNode } from "@/types/knowledge-graph";

export interface KnowledgeGraphFullData {
  nodes: GraphNode[];
  links: Array<{ source: string; target: string; relation: string }>;
}

let cached: KnowledgeGraphFullData | null = null;
let inflight: Promise<KnowledgeGraphFullData> | null = null;

/**
 * Single in-memory cache plus in-flight deduplication for GET /api/graph?full=1
 * (Explore: Graph, Topics, Relations, header entity search).
 */
export function fetchKnowledgeGraphFull(): Promise<KnowledgeGraphFullData> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;
  inflight = (async () => {
    const res = await fetch("/api/graph?full=1");
    if (!res.ok) throw new Error("Could not load knowledge graph.");
    const data = await res.json();
    const out: KnowledgeGraphFullData = {
      nodes: data.nodes ?? [],
      links: data.links ?? [],
    };
    cached = out;
    return out;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** For synchronous reads after a successful fetch (e.g. same tick). */
export function peekKnowledgeGraphFull(): KnowledgeGraphFullData | null {
  return cached;
}
