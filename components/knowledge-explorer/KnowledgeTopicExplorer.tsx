"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterInput } from "@/components/filters/FilterInput";
import { Tags, BookOpen, ExternalLink, Network } from "lucide-react";
import type { GraphNode } from "@/types/knowledge-graph";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import { useExplore } from "@/contexts/ExploreContext";
import { CrossReferencePanel } from "@/components/research/CrossReferencePanel";
import {
  buildTopicEntries,
  filterTopicEntries,
  exploreGraphEntityHref,
  exploreGraphSearchHref,
  exploreTopicsPrimaryHref,
  researchTopicConnectionsHref,
  topicGroupLabel,
  type TopicEntry,
  type TopicGroup,
} from "@/lib/explore/topics";
import { fetchKnowledgeGraphFull } from "@/lib/explore/knowledge-graph-full";

function isEntryHighlighted(entry: TopicEntry, entityParam: string | null, topicParam: string | null): boolean {
  if (topicParam) {
    try {
      if (decodeURIComponent(topicParam) === entry.name) return true;
    } catch {
      if (topicParam === entry.name) return true;
    }
  }
  if (entry.id && entityParam) {
    return resolveCanonicalGraphEntityId(entityParam) === entry.id;
  }
  return false;
}

export function KnowledgeTopicExplorer() {
  const { selectedEntity } = useExplore();
  const searchParams = useSearchParams();
  const entityParam = searchParams.get("entity");
  const topicParam = searchParams.get("topic");

  const [entries, setEntries] = useState<TopicEntry[]>(() => buildTopicEntries([]));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    fetchKnowledgeGraphFull()
      .then((data) => {
        if (cancelled) return;
        const nodes = (data.nodes ?? []) as GraphNode[];
        setEntries(buildTopicEntries(nodes));
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError("Could not load topics from the knowledge graph. Showing suggested themes only.");
        setEntries(buildTopicEntries([]));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => filterTopicEntries(entries, filterQuery), [entries, filterQuery]);

  const decodedTopic = useMemo(() => {
    if (!topicParam) return null;
    try {
      return decodeURIComponent(topicParam);
    } catch {
      return topicParam;
    }
  }, [topicParam]);

  const sections = useMemo(() => {
    const out: { group: TopicGroup; items: TopicEntry[] }[] = [];
    let current: TopicGroup | null = null;
    for (const e of filtered) {
      if (e.group !== current) {
        current = e.group;
        out.push({ group: e.group, items: [e] });
      } else {
        out[out.length - 1].items.push(e);
      }
    }
    return out;
  }, [filtered]);

  const entryIsHighlighted = useCallback(
    (entry: TopicEntry) => {
      if (isEntryHighlighted(entry, entityParam, topicParam)) return true;
      if (entry.id && selectedEntity?.id === entry.id) return true;
      return false;
    },
    [entityParam, topicParam, selectedEntity?.id]
  );

  return (
    <div className="w-full min-w-0 p-4 pb-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Tags className="h-5 w-5 text-primary" />
          Topics
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Choose a topic to see Quran and Hadith references matched to that theme. The knowledge graph and Research are
          optional ways to explore connections further.
        </p>

        <div className="mb-6 max-w-md">
          <FilterInput
            placeholder="Search topics..."
            value={filterQuery}
            onChange={setFilterQuery}
            className="h-9 text-sm"
          />
        </div>

        {decodedTopic && (
          <div className="mb-6 max-w-4xl space-y-2">
            <p className="text-sm font-semibold text-foreground">
              References for &ldquo;{decodedTopic}&rdquo;
              <span className="ml-2 font-normal text-muted-foreground text-xs hidden sm:inline">
                Tap a verse or hadith to open it; hadith links use the book number in the collection.
              </span>
            </p>
            <CrossReferencePanel type="topic" topic={decodedTopic} />
          </div>
        )}

        {loadError && (
          <p className="text-sm text-amber-600 dark:text-amber-400 mb-4" role="alert">
            {loadError}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No topics match your search.</p>
        ) : (
          <div className="space-y-8">
            {sections.map(({ group, items }) => (
              <section key={group} aria-labelledby={`topic-group-${group}`}>
                <h3 id={`topic-group-${group}`} className="text-sm font-medium text-muted-foreground mb-3">
                  {topicGroupLabel(group)}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {items.map((entry) => {
                    const primaryHref = exploreTopicsPrimaryHref(entry.name, entry.id);
                    const graphHref = entry.id ? exploreGraphEntityHref(entry.id) : exploreGraphSearchHref(entry.name);
                    const highlighted = entryIsHighlighted(entry);
                    return (
                      <div key={entry.id ?? `suggested-${entry.name}`} className="relative flex flex-col gap-1">
                        <Link
                          href={primaryHref}
                          scroll={false}
                          className="block min-h-0"
                          title="Show Quran and Hadith references for this topic"
                        >
                          <Card
                            className={`h-full min-h-[5.5rem] cursor-pointer transition-all hover:border-primary hover:-translate-y-0.5 ${
                              highlighted ? "border-primary ring-2 ring-primary/20" : ""
                            }`}
                          >
                            <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-1">
                              <span className="font-medium text-sm leading-tight">{entry.name}</span>
                              {entry.id ? (
                                <Badge variant="secondary" className="text-[10px] font-normal">
                                  In graph
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] font-normal">
                                  Suggested
                                </Badge>
                              )}
                            </CardContent>
                          </Card>
                        </Link>
                        <Link
                          href={graphHref}
                          scroll={false}
                          className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                        >
                          <Network className="h-3 w-3 shrink-0" />
                          Knowledge graph
                        </Link>
                        <Link
                          href={researchTopicConnectionsHref(entry.name)}
                          scroll={false}
                          className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground hover:text-primary"
                        >
                          <BookOpen className="h-3 w-3 shrink-0" />
                          Research
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
