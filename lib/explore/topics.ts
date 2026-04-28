/**
 * Explore + Research topic lists: merges curated labels with graph `topic` nodes.
 * Graph topic ids like `qawm-*` denote peoples/tribes; DEFAULT_TOPIC_LABELS are thematic
 * suggestions that may or may not have a matching node (id null until graph seed aligns).
 */

import type { GraphNode } from "@/types/knowledge-graph";

export const DEFAULT_TOPIC_LABELS = [
  "Faith",
  "Prayer",
  "Charity",
  "Justice",
  "Patience",
  "Gratitude",
  "Forgiveness",
  "Humility",
  "Knowledge",
  "Family",
  "Peace",
] as const;

export type TopicGroup = "suggested_theme" | "qawm" | "graph_other";

export interface TopicEntry {
  /** Graph node id; null when the label has no matching topic node yet */
  id: string | null;
  name: string;
  href?: string;
  arabic?: string;
  group: TopicGroup;
}

const GROUP_LABELS: Record<TopicGroup, string> = {
  suggested_theme: "Suggested themes",
  qawm: "Peoples & tribes",
  graph_other: "More topics",
};

export function topicGroupLabel(group: TopicGroup): string {
  return GROUP_LABELS[group];
}

/**
 * Curated order: suggested themes (DEFAULT order, with graph matches merged),
 * then qawm-* nodes A–Z, then remaining graph topics A–Z.
 */
export function buildTopicEntries(graphNodes: GraphNode[]): TopicEntry[] {
  const topicNodes = graphNodes.filter((n) => n.type === "topic");
  const byNameLower = new Map<string, GraphNode>();
  for (const n of topicNodes) {
    byNameLower.set(n.name.toLowerCase(), n);
  }

  const usedIds = new Set<string>();
  const suggested: TopicEntry[] = [];

  for (const label of DEFAULT_TOPIC_LABELS) {
    const n = byNameLower.get(label.toLowerCase());
    if (n) {
      usedIds.add(n.id);
      suggested.push({
        id: n.id,
        name: n.name,
        href: n.href,
        arabic: n.arabic,
        group: "suggested_theme",
      });
    } else {
      suggested.push({
        id: null,
        name: label,
        group: "suggested_theme",
      });
    }
  }

  const qawm: TopicEntry[] = [];
  const other: TopicEntry[] = [];

  for (const n of topicNodes) {
    if (usedIds.has(n.id)) continue;
    const entry: TopicEntry = {
      id: n.id,
      name: n.name,
      href: n.href,
      arabic: n.arabic,
      group: n.id.startsWith("qawm-") ? "qawm" : "graph_other",
    };
    if (entry.group === "qawm") qawm.push(entry);
    else other.push(entry);
  }

  const sortByName = (a: TopicEntry, b: TopicEntry) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  qawm.sort(sortByName);
  other.sort(sortByName);

  return [...suggested, ...qawm, ...other];
}

export function filterTopicEntries(entries: TopicEntry[], query: string): TopicEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((e) => e.name.toLowerCase().includes(q));
}

export function findTopicEntryByName(entries: TopicEntry[], name: string | null | undefined): TopicEntry | undefined {
  if (!name) return undefined;
  const lower = name.toLowerCase();
  return entries.find((e) => e.name.toLowerCase() === lower);
}

/** Open graph on this topic node (canonical id in URL). */
export function exploreGraphEntityHref(entityId: string): string {
  return `/explore?view=graph&entity=${encodeURIComponent(entityId)}`;
}

/**
 * Primary Topics tab URL (Quran/Hadith–first). Optional graph `entity` keeps highlight in sync with graph-backed topics.
 */
export function exploreTopicsPrimaryHref(topicName: string, entityId?: string | null): string {
  const params = new URLSearchParams();
  params.set("view", "topics");
  params.set("topic", topicName);
  if (entityId?.trim()) params.set("entity", entityId.trim());
  return `/explore?${params.toString()}`;
}

/** Stay on Topics tab with topic highlight (no entity). */
export function exploreTopicsHighlightHref(topicName: string): string {
  return exploreTopicsPrimaryHref(topicName);
}

/** Open Graph with search query — use for suggested themes with no graph node so navigation always does something. */
export function exploreGraphSearchHref(topicName: string): string {
  return `/explore?view=graph&q=${encodeURIComponent(topicName)}`;
}

export function researchTopicConnectionsHref(topicName: string): string {
  return `/research?tab=topics&topic=${encodeURIComponent(topicName)}`;
}
