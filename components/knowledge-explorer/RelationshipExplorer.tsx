"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";
import Link from "next/link";
import { useExplore } from "@/contexts/ExploreContext";
import { fetchKnowledgeGraphFull, type KnowledgeGraphFullData } from "@/lib/explore/knowledge-graph-full";
import { formatRelationLabel, relationTypesByFrequency } from "@/lib/explore/relation-display";
import { findMatchingNodes, twoHopNeighborRows, type RelationExplorerRow } from "@/lib/explore/relation-neighbors";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import type { GraphNode } from "@/types/knowledge-graph";
import { cn } from "@/lib/utils";
import { RelationFiltersPanel } from "@/components/knowledge-explorer/relationship-explorer/RelationFiltersPanel";
import { RelationResultsScroll } from "@/components/knowledge-explorer/relationship-explorer/RelationResultsScroll";
import { RE_EXPLORER_ROOT_CLASS, RE_EXPLORER_SHELL_CLASS } from "@/lib/explore/relationship-explorer-ui";

const RELATION_CHIP_CAP = 28;

export function RelationshipExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const topicParam = searchParams.get("topic");
  const entityParam = searchParams.get("entity");
  const qParam = searchParams.get("q");
  const { selectedEntity, searchQuery, setSelectedEntity, setSearchQuery, setView } = useExplore();

  const [entityQuery, setEntityQuery] = useState("");
  const [selectedRelation, setSelectedRelation] = useState("");
  const [depth, setDepth] = useState<1 | 2>(1);
  const [results, setResults] = useState<RelationExplorerRow[]>([]);
  const [candidates, setCandidates] = useState<GraphNode[]>([]);
  const [focalNodeId, setFocalNodeId] = useState<string | null>(null);

  const [graphLoading, setGraphLoading] = useState(true);
  const [graphLoadError, setGraphLoadError] = useState<string | null>(null);
  const [relationError, setRelationError] = useState<string | null>(null);
  const [graphData, setGraphData] = useState<KnowledgeGraphFullData | null>(null);

  const [searchWorking, setSearchWorking] = useState(false);
  const [copied, setCopied] = useState(false);

  const urlSyncedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setGraphLoading(true);
    setGraphLoadError(null);
    fetchKnowledgeGraphFull()
      .then((d) => {
        if (!cancelled) setGraphData(d);
      })
      .catch((e: unknown) => {
        if (!cancelled) setGraphLoadError(e instanceof Error ? e.message : "Could not load graph.");
      })
      .finally(() => {
        if (!cancelled) setGraphLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Seed empty input from Explore / URL */
  useEffect(() => {
    if (entityQuery.trim()) return;
    const fromEntity =
      selectedEntity?.name && selectedEntity.name !== selectedEntity.id ? selectedEntity.name : null;
    const qUrl = qParam ? (() => { try { return decodeURIComponent(qParam); } catch { return qParam; } })() : null;
    const next = fromEntity ?? qUrl ?? searchQuery ?? "";
    if (next) setEntityQuery(next);
  }, [selectedEntity?.id, selectedEntity?.name, qParam, searchQuery, entityQuery]);

  const relationChips = useMemo(() => {
    if (!graphData?.links.length) return [];
    return relationTypesByFrequency(graphData.links).slice(0, RELATION_CHIP_CAP);
  }, [graphData]);

  const topicsTabHref = useMemo(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("view", "topics");
    return `/explore?${p.toString()}`;
  }, [searchParams]);

  const pushExploreUrl = useCallback(
    (opts: { entityId: string | null; q: string | null }) => {
      const p = new URLSearchParams(searchParams.toString());
      p.set("view", "relations");
      if (opts.entityId) p.set("entity", opts.entityId);
      else p.delete("entity");
      if (opts.q) p.set("q", opts.q);
      else p.delete("q");
      router.replace(`/explore?${p.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const applyEntitySelection = useCallback(
    (node: GraphNode, qForUrl: string) => {
      setSelectedEntity({
        id: node.id,
        type: node.type,
        name: node.name,
        arabic: node.arabic,
        href: node.href,
      });
      setSearchQuery(qForUrl.trim());
      pushExploreUrl({ entityId: node.id, q: qForUrl.trim() || null });
      setFocalNodeId(node.id);
      setCandidates([]);
      setRelationError(null);
      urlSyncedKeyRef.current = `${node.id}|${qForUrl.trim() || ""}`;
    },
    [pushExploreUrl, setSearchQuery, setSelectedEntity]
  );

  /** Load results when focal node or filters change (single source of fetch). */
  useEffect(() => {
    if (!graphData || !focalNodeId) {
      if (!focalNodeId) setResults([]);
      return;
    }
    const node = graphData.nodes.find((n) => n.id === focalNodeId);
    if (!node) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setSearchWorking(true);
    setRelationError(null);

    (async () => {
      try {
        const res = await fetch(`/api/graph?node=${encodeURIComponent(focalNodeId)}&detail=1`);
        if (!res.ok) throw new Error("Could not load relations for this entity.");
        const d = (await res.json()) as {
          neighbors?: Array<{ name: string; type: string; relation: string; href?: string }>;
        };
        const raw = d.neighbors ?? [];
        const oneHop: RelationExplorerRow[] = raw
          .filter((n) => !selectedRelation || n.relation === selectedRelation)
          .map((n) => ({
            name: n.name,
            type: n.type,
            relation: formatRelationLabel(n.relation),
            href: n.href,
            hop: 1,
          }));

        let merged = oneHop;
        if (depth === 2) {
          merged = [...oneHop, ...twoHopNeighborRows(focalNodeId, graphData, selectedRelation)];
        }
        if (!cancelled) setResults(merged);
      } catch (e: unknown) {
        if (!cancelled) {
          setRelationError(e instanceof Error ? e.message : "Could not load relations.");
          setResults([]);
        }
      } finally {
        if (!cancelled) setSearchWorking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [focalNodeId, depth, selectedRelation, graphData]);

  const handleSearch = useCallback(() => {
    if (!entityQuery.trim()) return;
    if (!graphData) {
      setRelationError("Graph is still loading.");
      return;
    }
    const q = entityQuery.trim();
    const matches = findMatchingNodes(q, graphData.nodes);
    if (matches.length === 0) {
      setResults([]);
      setCandidates([]);
      setFocalNodeId(null);
      pushExploreUrl({ entityId: null, q });
      return;
    }
    if (matches.length > 1) {
      setCandidates(matches);
      setFocalNodeId(null);
      setResults([]);
      pushExploreUrl({ entityId: null, q });
      return;
    }
    applyEntitySelection(matches[0], q);
  }, [entityQuery, graphData, pushExploreUrl, applyEntitySelection]);

  /** Deep link: sync from URL once graph is ready (`entity`, `q`, or both). */
  useEffect(() => {
    if (graphLoading || !graphData) return;

    const eKey = entityParam ? resolveCanonicalGraphEntityId(entityParam) : "";
    const key = `${eKey}|${qParam ?? ""}`;
    if (urlSyncedKeyRef.current === key) return;

    if (entityParam) {
      const node = graphData.nodes.find(
        (n) => n.id === eKey || n.id.replace(/-/g, "_") === eKey.replace(/-/g, "_")
      );
      if (!node) {
        urlSyncedKeyRef.current = key;
        return;
      }
      setEntityQuery(node.name);
      const qDecoded = qParam
        ? (() => {
            try {
              return decodeURIComponent(qParam);
            } catch {
              return qParam;
            }
          })()
        : node.name;
      applyEntitySelection(node, qDecoded);
      return;
    }

    if (qParam) {
      let decoded: string;
      try {
        decoded = decodeURIComponent(qParam);
      } catch {
        decoded = qParam;
      }
      const matches = findMatchingNodes(decoded, graphData.nodes);
      setEntityQuery(decoded);
      if (matches.length === 1) {
        applyEntitySelection(matches[0], decoded);
      } else if (matches.length > 1) {
        urlSyncedKeyRef.current = key;
        setCandidates(matches);
        setFocalNodeId(null);
        setResults([]);
      } else {
        urlSyncedKeyRef.current = key;
        setFocalNodeId(null);
        setResults([]);
      }
    }
  }, [graphLoading, graphData, entityParam, qParam, applyEntitySelection]);

  const onPickCandidate = (node: GraphNode) => {
    setEntityQuery(node.name);
    applyEntitySelection(node, node.name);
  };

  const copyShareLink = useCallback(() => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("view", "relations");
    if (focalNodeId) p.set("entity", focalNodeId);
    if (entityQuery.trim()) p.set("q", entityQuery.trim());
    const url = `${typeof window !== "undefined" ? window.location.origin : ""}/explore?${p.toString()}`;
    void navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [searchParams, focalNodeId, entityQuery]);

  const goToGraph = useCallback(() => {
    if (!focalNodeId) return;
    const node = graphData?.nodes.find((n) => n.id === focalNodeId);
    if (node) {
      setSelectedEntity({
        id: node.id,
        type: node.type,
        name: node.name,
        arabic: node.arabic,
        href: node.href,
      });
    }
    setView("graph");
  }, [focalNodeId, graphData?.nodes, setSelectedEntity, setView]);

  const showNoMatchHint =
    !graphLoading &&
    !graphLoadError &&
    !relationError &&
    !searchWorking &&
    entityQuery.trim().length > 0 &&
    results.length === 0 &&
    candidates.length === 0 &&
    !focalNodeId;

  const showFilteredEmpty =
    Boolean(focalNodeId) &&
    !graphLoading &&
    !searchWorking &&
    !relationError &&
    results.length === 0;

  /** Relation-type chips: only before any result rows; hide once results load (or while loading them). */
  const showRelationFilters =
    results.length === 0 && !(focalNodeId && searchWorking);

  return (
    <div className={RE_EXPLORER_ROOT_CLASS}>
      <div className={RE_EXPLORER_SHELL_CLASS}>
        <div className="shrink-0 space-y-3 pt-4">
          <h2 className="text-lg font-semibold">Relationship Explorer</h2>
          <p className="text-sm text-muted-foreground">
            Entity → Relation → Result. Explore connections without the graph.
          </p>

          {topicParam && (
            <div
              className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
              role="status"
            >
              The <span className="font-medium text-foreground">topic</span> filter applies to the{" "}
              <Link href={topicsTabHref} scroll={false} className="text-primary underline-offset-4 hover:underline">
                Topics
              </Link>{" "}
              tab. Here you search the knowledge graph by entity name or id.
            </div>
          )}

          {(graphLoadError || relationError) && (
            <p className="text-sm text-destructive" role="alert">
              {graphLoadError ?? relationError}
            </p>
          )}

          <div>
            <label htmlFor="relations-entity" className="mb-2 block text-sm font-medium">
              Entity
            </label>
            <div className="flex gap-2">
              <Input
                id="relations-entity"
                placeholder="e.g. Ali ibn Abi Talib, Battle of Badr"
                value={entityQuery}
                onChange={(e) => setEntityQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                disabled={graphLoading || !!graphLoadError}
                aria-describedby="relations-entity-hint"
              />
              <Button
                type="button"
                onClick={handleSearch}
                disabled={graphLoading || !!graphLoadError || searchWorking}
                aria-busy={searchWorking}
              >
                <Search className="h-4 w-4" />
              </Button>
            </div>
            <p id="relations-entity-hint" className="mt-1 text-xs text-muted-foreground">
              Match by entity name or id (partial match). Multiple matches show a list to choose from.
            </p>
          </div>

          {graphLoading && (
            <div className="space-y-2" aria-live="polite">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium">Depth</span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={depth === 1 ? "default" : "outline"}
                size="sm"
                className="text-xs"
                onClick={() => setDepth(1)}
                disabled={graphLoading}
              >
                1 hop
              </Button>
              <Button
                type="button"
                variant={depth === 2 ? "default" : "outline"}
                size="sm"
                className="text-xs"
                onClick={() => setDepth(2)}
                disabled={graphLoading || !graphData}
              >
                2 hops
              </Button>
            </div>
          </div>

          {showRelationFilters && (
            <RelationFiltersPanel
              chips={relationChips}
              selectedRelation={selectedRelation}
              onToggle={(relation) => setSelectedRelation(selectedRelation === relation ? "" : relation)}
              formatLabel={formatRelationLabel}
            />
          )}

          {candidates.length > 1 && (
            <Card>
              <CardContent className="p-4">
                <h3 className="mb-2 text-sm font-semibold">Multiple matches — pick one</h3>
                <ul className="max-h-48 space-y-1 overflow-y-auto" role="listbox">
                  {candidates.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        className={cn(
                          "w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted",
                          "focus-visible:outline focus-visible:ring-2 focus-visible:ring-ring"
                        )}
                        onClick={() => onPickCandidate(n)}
                      >
                        <span className="font-medium">{n.name}</span>{" "}
                        <span className="text-xs text-muted-foreground">
                          ({n.type}) · {n.id}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {searchWorking && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Loading relations…
            </p>
          )}

          {!graphLoading && !graphLoadError && !entityQuery.trim() && (
            <p className="text-sm text-muted-foreground">
              Search for a figure, battle, location, or topic node. Example:{" "}
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setEntityQuery("prophet-muhammad");
                }}
              >
                prophet-muhammad
              </button>
              ,{" "}
              <button
                type="button"
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => {
                  setEntityQuery("battle-badr");
                }}
              >
                battle-badr
              </button>
              .
            </p>
          )}

          {showNoMatchHint && (
            <p className="text-sm text-muted-foreground">
              No results for this query. Try another name or id, clear the relation filter, or switch depth.
            </p>
          )}

          {showFilteredEmpty && (
            <p className="text-sm text-muted-foreground">
              No connections match the current filters. Clear the relation filter or try the other depth.
            </p>
          )}
        </div>

        {results.length > 0 && (
          <div className="w-full shrink-0 pt-3">
            <RelationResultsScroll
              results={results}
              copied={copied}
              onViewOnGraph={goToGraph}
              onCopyLink={copyShareLink}
            />
          </div>
        )}
      </div>
    </div>
  );
}
