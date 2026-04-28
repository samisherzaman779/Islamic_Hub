"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FilterInput } from "@/components/filters/FilterInput";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tags, ExternalLink } from "lucide-react";
import type { GraphNode } from "@/types/knowledge-graph";
import { CrossReferencePanel } from "./CrossReferencePanel";
import {
  buildTopicEntries,
  filterTopicEntries,
  findTopicEntryByName,
  exploreGraphEntityHref,
  exploreGraphSearchHref,
  exploreTopicsHighlightHref,
} from "@/lib/explore/topics";

export function TopicExplorer() {
  const searchParams = useSearchParams();
  const initialTopic = searchParams.get("topic");
  const [entries, setEntries] = useState(() => buildTopicEntries([]));
  const [loading, setLoading] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(initialTopic);
  const [filterQuery, setFilterQuery] = useState("");

  useEffect(() => {
    if (initialTopic) setSelectedTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    fetch("/api/graph?full=1")
      .then((res) => res.json())
      .then((data) => {
        const nodes = (data.nodes ?? []) as GraphNode[];
        setEntries(buildTopicEntries(nodes));
      })
      .catch(() => setEntries(buildTopicEntries([])))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => filterTopicEntries(entries, filterQuery), [entries, filterQuery]);
  const topicNames = useMemo(() => filtered.map((e) => e.name), [filtered]);

  const selectedEntry = useMemo(
    () => findTopicEntryByName(entries, selectedTopic ?? undefined),
    [entries, selectedTopic]
  );

  const exploreGraphHref = useMemo(() => {
    if (!selectedTopic) return "/explore?view=graph";
    if (selectedEntry?.id) return exploreGraphEntityHref(selectedEntry.id);
    return exploreGraphSearchHref(selectedTopic);
  }, [selectedTopic, selectedEntry]);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-4 p-4">
      <aside className="hidden lg:flex flex-col w-64 shrink-0 overflow-hidden border rounded-lg bg-muted/20 dark:border-white/10">
        <div className="p-3 border-b">
          <FilterInput
            placeholder="Search topics..."
            value={filterQuery}
            onChange={setFilterQuery}
            className="h-8 text-sm"
          />
        </div>
        <ScrollArea className="flex-1 min-h-0">
          <div className="p-2 space-y-0.5">
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))
            ) : (
              topicNames.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTopic(t)}
                  className={`w-full text-left rounded-lg px-3 py-2 text-sm transition-colors ${
                    selectedTopic === t ? "bg-primary/15 text-primary font-medium" : "hover:bg-muted"
                  }`}
                >
                  {t}
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto">
        {selectedTopic ? (
          <Card className="border-primary/20 dark:border-primary/30 mb-4">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Tags className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold">{selectedTopic}</h2>
              </div>
              <p className="text-muted-foreground text-sm mb-4">
                Explore Quran ayahs, Hadith, and Sahaba stories related to this topic.
              </p>
              <div className="flex flex-wrap gap-4 items-center">
                <Link href={exploreGraphHref} className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                  View in Knowledge Graph
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={exploreTopicsHighlightHref(selectedTopic)}
                  className="text-sm text-muted-foreground hover:text-primary hover:underline inline-flex items-center gap-1"
                >
                  Open in Explore (Topics tab)
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <Tags className="h-12 w-12 mb-4 opacity-50" />
            <p>Select a topic to explore connections.</p>
          </div>
        )}
      </main>

      <aside className="hidden xl:flex flex-col w-80 shrink-0 overflow-hidden">
        <CrossReferencePanel type="topic" topic={selectedTopic ?? undefined} />
      </aside>
    </div>
  );
}
