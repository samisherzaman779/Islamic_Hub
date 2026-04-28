"use client";

import { useEffect, useState, useCallback, useMemo, useRef, useImperativeHandle } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { GraphToolbar } from "./GraphToolbar";
import { GraphLegendInteractive } from "./GraphLegendInteractive";
import { GraphInfoPanel } from "./GraphInfoPanel";
import { GraphSearch } from "./GraphSearch";
import { GraphStatsPanel } from "./GraphStatsPanel";
import { GraphOnboarding } from "./GraphOnboarding";
import { GraphGuidedCards } from "./GraphGuidedCards";
import { GraphDeepLinkBanner } from "./GraphDeepLinkBanner";
import { GraphEmptyState } from "./GraphEmptyState";
import { GraphNodeTooltip } from "./GraphNodeTooltip";
import { GraphMiniMap } from "./GraphMiniMap";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import { formatGraphNodeDisplayName } from "@/lib/islamic/salawat";
import { cn } from "@/lib/utils";
import { fetchKnowledgeGraphFull } from "@/lib/explore/knowledge-graph-full";

const ForceGraph2D = dynamic(
  () => import("rfg2d").then((mod) => mod.default),
  { ssr: false }
);

interface GraphNode {
  id: string;
  type: string;
  name: string;
  arabic?: string;
  href?: string;
}

interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  relation: string;
}

const TYPE_COLORS: Record<string, string> = {
  prophet: "hsl(180 70% 45%)",
  miracle: "hsl(50 90% 55%)",
  sahabi: "hsl(var(--primary))",
  ahl_al_bayt: "hsl(280 70% 50%)",
  battle: "hsl(0 70% 50%)",
  location: "hsl(200 70% 50%)",
  quran: "hsl(150 70% 45%)",
  hadith: "hsl(40 70% 50%)",
  scholar: "hsl(320 70% 50%)",
  topic: "hsl(45 70% 50%)",
};

const TYPE_OPTIONS = [
  { value: "all", label: "All types" },
  { value: "prophet", label: "Prophets" },
  { value: "miracle", label: "Miracles" },
  { value: "sahabi", label: "Sahaba" },
  { value: "hadith", label: "Hadith narrators" },
  { value: "scholar", label: "Scholars" },
  { value: "ahl_al_bayt", label: "Ahl al-Bayt" },
  { value: "battle", label: "Battles" },
  { value: "location", label: "Locations" },
  { value: "quran", label: "Quran" },
  { value: "topic", label: "Topics" },
];

const ALL_TYPES = new Set(["prophet", "miracle", "sahabi", "ahl_al_bayt", "battle", "location", "quran", "hadith", "scholar", "topic"]);

export interface KnowledgeGraphViewProps {
  /** When true, use parent's entity panel; hide duplicate sidebar/search; call onEntitySelect on node click */
  embedded?: boolean;
  onEntitySelect?: (entity: { id: string; type: string; name: string; arabic?: string; href?: string } | null) => void;
  /** When embedded, use parent's visible types instead of internal state */
  externalVisibleTypes?: Set<string>;
  externalOnToggleVisibleType?: (type: string) => void;
  /** When embedded, use parent's type filter */
  externalTypeFilter?: string;
  externalOnTypeFilterChange?: (filter: string) => void;
  /** Ref for imperative methods (resetView, focusSelected) */
  graphControlRef?: React.RefObject<{ resetView: () => void; focusSelected: () => void } | null>;
}

export function KnowledgeGraphView({
  embedded,
  onEntitySelect,
  externalVisibleTypes,
  externalOnToggleVisibleType,
  externalTypeFilter,
  externalOnTypeFilterChange,
  graphControlRef,
}: KnowledgeGraphViewProps = {}) {
  const searchParams = useSearchParams();
  const entityParam = searchParams.get("entity");
  /** Always call latest callback without listing it as an effect dependency (avoids infinite loops). */
  const onEntitySelectRef = useRef(onEntitySelect);
  onEntitySelectRef.current = onEntitySelect;
  const graphRef = useRef<{ centerAt?: (x?: number, y?: number, ms?: number) => void; zoomToFit?: (ms?: number, padding?: number, filter?: (n: object) => boolean) => void } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [graphData, setGraphData] = useState<{
    nodes: GraphNode[];
    links: Array<{ source: string; target: string; relation: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [neighbors, setNeighbors] = useState<Array<{ id: string; name: string; type: string; relation: string; href?: string }>>([]);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(ALL_TYPES);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(new Set());
  const [showRelationLabels, setShowRelationLabels] = useState(false);
  const [clusterMode, setClusterMode] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  useEffect(() => {
    fetchKnowledgeGraphFull()
      .then((data) => {
        setGraphData({ nodes: data.nodes ?? [], links: data.links ?? [] });
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const resolvedEntity = entityParam ? resolveCanonicalGraphEntityId(entityParam) : "";
    if (resolvedEntity && graphData?.nodes) {
      const node = graphData.nodes.find(
        (n) =>
          n.id === resolvedEntity ||
          n.id.replace(/-/g, "_") === resolvedEntity.replace(/-/g, "_")
      );
      if (node) {
        setSelectedNode(node);
        if (!embedded) setMobilePanelOpen(true);
        if (embedded && onEntitySelectRef.current) {
          onEntitySelectRef.current({
            id: node.id,
            type: node.type,
            name: formatGraphNodeDisplayName({
              id: node.id,
              type: node.type,
              name: node.name,
            }),
            arabic: node.arabic,
            href: node.href,
          });
        }
        fetch(`/api/graph?node=${node.id}&detail=1`)
          .then((r) => r.json())
          .then((d) => setNeighbors(d.neighbors ?? []));
        const connected = new Set<string>([node.id]);
        for (const l of graphData.links) {
          if (l.source === node.id) connected.add(l.target);
          if (l.target === node.id) connected.add(l.source);
        }
        setHighlightedNodeIds(connected);
        setTimeout(() => {
          graphRef.current?.zoomToFit?.(800, 50, (n) => connected.has((n as GraphNode).id));
        }, 400);
      }
    }
  }, [entityParam, graphData, embedded]);

  const resolvedGraphData = useMemo(() => {
    if (!graphData?.nodes?.length || !graphData?.links?.length) return graphData;
    const nodeMap = new Map(graphData.nodes.map((n) => [n.id, n]));
    const resolvedLinks = graphData.links
      .map((link) => {
        const source = nodeMap.get(link.source);
        const target = nodeMap.get(link.target);
        if (!source || !target) return null;
        return { ...link, source, target };
      })
      .filter((l): l is GraphLink & { source: GraphNode; target: GraphNode } => l != null);
    return { nodes: graphData.nodes, links: resolvedLinks };
  }, [graphData]);

  const effectiveVisibleTypes = embedded && externalVisibleTypes ? externalVisibleTypes : visibleTypes;
  const effectiveTypeFilter = embedded && externalTypeFilter != null ? externalTypeFilter : typeFilter;

  useImperativeHandle(
    graphControlRef,
    () => ({
      resetView: () => {
        graphRef.current?.zoomToFit?.(400, 80);
      },
      focusSelected: () => {
        if (selectedNode) {
          graphRef.current?.zoomToFit?.(600, 100, (n) => (n as GraphNode).id === selectedNode.id);
        }
      },
    }),
    [selectedNode]
  );

  const filteredData = useMemo(() => {
    if (!resolvedGraphData) return null;
    let nodes = resolvedGraphData.nodes;
    if (effectiveTypeFilter !== "all") nodes = nodes.filter((n) => n.type === effectiveTypeFilter);
    nodes = nodes.filter((n) => effectiveVisibleTypes.has(n.type));
    const filteredIds = new Set(nodes.map((n) => n.id));
    const filteredLinks = resolvedGraphData.links.filter(
      (l) =>
        filteredIds.has((l.source as GraphNode).id ?? (l.source as string)) &&
        filteredIds.has((l.target as GraphNode).id ?? (l.target as string))
    );
    return { nodes, links: filteredLinks };
  }, [resolvedGraphData, effectiveTypeFilter, effectiveVisibleTypes]);

  const stats = useMemo(() => {
    if (!graphData) return { nodeCount: 0, edgeCount: 0, counts: {} as Record<string, number> };
    const counts: Record<string, number> = {};
    for (const n of graphData.nodes) {
      counts[n.type] = (counts[n.type] ?? 0) + 1;
    }
    return {
      nodeCount: graphData.nodes.length,
      edgeCount: graphData.links.length,
      counts,
    };
  }, [graphData]);

  const handleNodeClick = useCallback(
    (node: object, _event: MouseEvent) => {
      const n = node as GraphNode;
      if (embedded && onEntitySelectRef.current) {
        onEntitySelectRef.current({
          id: n.id,
          type: n.type,
          name: formatGraphNodeDisplayName({ id: n.id, type: n.type, name: n.name }),
          arabic: n.arabic,
          href: n.href,
        });
      }
      setSelectedNode(n);
      if (!embedded) setMobilePanelOpen(true);
      fetch(`/api/graph?node=${n.id}&detail=1`)
        .then((r) => r.json())
        .then((d) => setNeighbors(d.neighbors ?? []));
      const links = graphData?.links ?? [];
      const connected = new Set<string>([n.id]);
      for (const l of links) {
        if (l.source === n.id) connected.add(l.target);
        if (l.target === n.id) connected.add(l.source);
      }
      setHighlightedNodeIds(connected);
    },
    [graphData?.links, embedded]
  );

  const handleSearchSelect = useCallback(
    (nodeId: string) => {
      const node = graphData?.nodes.find((n) => n.id === nodeId);
      if (node) {
        handleNodeClick(node, {} as MouseEvent);
        setTimeout(() => {
          graphRef.current?.zoomToFit?.(800, 80, (n) => (n as GraphNode).id === nodeId);
        }, 300);
      }
    },
    [graphData?.nodes, handleNodeClick]
  );

  const handleBackgroundClick = useCallback(() => {
    setSelectedNode(null);
    setNeighbors([]);
    setHighlightedNodeIds(new Set());
    if (embedded && onEntitySelectRef.current) onEntitySelectRef.current(null);
  }, [embedded]);

  const handleTopicClick = useCallback(
    (id: string) => {
      const node = graphData?.nodes.find((n) => n.id === id);
      if (node) handleSearchSelect(id);
    },
    [graphData?.nodes, handleSearchSelect]
  );

  const handleLegendToggle = useCallback((type: string) => {
    if (embedded && externalOnToggleVisibleType) {
      externalOnToggleVisibleType(type);
    } else {
      setVisibleTypes((prev) => {
        const next = new Set(prev);
        if (next.has(type)) next.delete(type);
        else next.add(type);
        return next;
      });
    }
  }, [embedded, externalOnToggleVisibleType]);

  const handleResetView = useCallback(() => {
    graphRef.current?.zoomToFit?.(400, 80);
  }, []);

  const handleFocusSelected = useCallback(() => {
    if (selectedNode) {
      graphRef.current?.zoomToFit?.(600, 100, (n) => (n as GraphNode).id === selectedNode.id);
    }
  }, [selectedNode]);

  const handleResetGraph = useCallback(() => {
    setSelectedNode(null);
    setNeighbors([]);
    setHighlightedNodeIds(new Set());
    if (embedded && onEntitySelectRef.current) onEntitySelectRef.current(null);
    window.history.replaceState({}, "", "/explore");
  }, [embedded]);

  const handleResetFilters = useCallback(() => {
    setTypeFilter("all");
    setVisibleTypes(ALL_TYPES);
  }, []);

  const handleNodeHover = useCallback((node: object | null) => {
    setHoveredNode(node as GraphNode | null);
  }, []);

  const handleGraphMouseMove = useCallback((e: React.MouseEvent) => {
    setTooltipPos({ x: e.clientX, y: e.clientY });
  }, []);

  const handleGuidedSelect = useCallback((filter: string) => {
    if (embedded && externalOnTypeFilterChange) {
      externalOnTypeFilterChange(filter);
    } else {
      setTypeFilter(filter);
    }
  }, [embedded, externalOnTypeFilterChange]);

  if (loading) {
    return (
      <Skeleton
        className={cn(
          "w-full rounded-xl",
          embedded ? "min-h-[min(45vh,420px)] w-full max-lg:flex-none flex-1" : "h-[70vh]"
        )}
      />
    );
  }

  if (error || !graphData) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="text-muted-foreground">
          {error ?? "Failed to load graph. Run npm run build:graph to generate the graph data."}
        </p>
      </div>
    );
  }

  if (graphData.nodes.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="text-muted-foreground">
          No graph data. Run <code className="rounded bg-muted px-1">npm run build:graph</code> to generate.
        </p>
      </div>
    );
  }

  const displayData = filteredData ?? resolvedGraphData ?? graphData;
  const hasHighlight = highlightedNodeIds.size > 0;
  const isEmpty = displayData.nodes.length === 0;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 overflow-hidden",
        embedded
          ? "min-h-0 w-full max-lg:h-auto max-lg:flex-none max-lg:overflow-visible lg:flex-1 lg:overflow-hidden"
          : "h-full min-h-0 lg:flex-row"
      )}
    >
      {/* Left Panel - Desktop (hidden when embedded; parent provides ExploreSidebar) */}
      {!embedded && (
        <aside className="hidden min-h-0 w-64 shrink-0 gap-4 overflow-y-auto overscroll-y-contain lg:flex lg:flex-col">
          <GraphSearch
            nodes={graphData.nodes}
            onSelect={handleSearchSelect}
            placeholder="Search entity..."
            className="w-full"
          />
          <GraphToolbar
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            onResetView={handleResetView}
            onFocusSelected={handleFocusSelected}
            showRelationLabels={showRelationLabels}
            onToggleRelationLabels={() => setShowRelationLabels((v) => !v)}
            clusterMode={clusterMode}
            onToggleClusterMode={() => setClusterMode((v) => !v)}
            selectedNodeId={selectedNode?.id ?? null}
            typeOptions={TYPE_OPTIONS}
          />
          <GraphLegendInteractive visibleTypes={effectiveVisibleTypes} onToggle={handleLegendToggle} />
          <GraphStatsPanel
            nodeCount={stats.nodeCount}
            edgeCount={stats.edgeCount}
            counts={stats.counts}
          />
        </aside>
      )}

      {/* Mobile: Search + toolbar row (hidden when embedded) */}
      {!embedded && (
        <div className="lg:hidden flex flex-col gap-3">
          <GraphSearch nodes={graphData.nodes} onSelect={handleSearchSelect} placeholder="Search..." className="w-full" />
          <div className="flex gap-2 overflow-x-auto pb-2">
            {TYPE_OPTIONS.slice(1).map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setTypeFilter(o.value)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  typeFilter === o.value ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Center - Graph */}
      <main
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-4",
          embedded &&
            "min-h-0 max-lg:h-auto max-lg:flex-none max-lg:overflow-visible lg:overflow-hidden"
        )}
      >
        <div className="flex shrink-0 flex-col gap-2 md:gap-4">
          <GraphOnboarding embedded={embedded} />
          <GraphGuidedCards onSelect={handleGuidedSelect} />
          {entityParam && selectedNode && (
            <GraphDeepLinkBanner
              entityName={formatGraphNodeDisplayName({
                id: selectedNode.id,
                type: selectedNode.type,
                name: selectedNode.name,
              })}
              onReset={handleResetGraph}
            />
          )}
        </div>
        <div
          className={cn(
            "relative overflow-hidden rounded-xl border bg-card",
            embedded && "flex min-h-0 max-lg:flex-none flex-col lg:flex-1"
          )}
        >
          <div
            ref={containerRef}
            className={cn(
              "relative w-full",
              embedded
                ? "max-lg:h-[min(52dvh,420px)] max-lg:min-h-[260px] max-lg:flex-none min-h-[min(320px,55dvh)] flex-1 lg:min-h-0"
                : "h-[400px] lg:h-[500px]"
            )}
            style={!embedded ? { minHeight: 400 } : undefined}
            onMouseMove={handleGraphMouseMove}
          >
          <ForceGraph2D
            ref={graphRef}
            graphData={displayData}
            nodeId="id"
            nodeLabel={(n: object) => {
              const gn = n as GraphNode;
              return formatGraphNodeDisplayName({ id: gn.id, type: gn.type, name: gn.name });
            }}
            nodeColor={(n: object) => TYPE_COLORS[(n as GraphNode).type] ?? "hsl(0,0%,50%)"}
            nodeVal={(n: object) => ((n as GraphNode).type === "prophet" || (n as GraphNode).type === "sahabi" || (n as GraphNode).type === "ahl_al_bayt" ? 8 : 5)}
            nodeVisibility={
              hasHighlight
                ? (n: object) => highlightedNodeIds.has((n as GraphNode).id)
                : undefined
            }
            linkColor="rgba(120,120,120,0.7)"
            linkWidth={2}
            linkLabel={showRelationLabels ? (l: object) => (l as GraphLink).relation : undefined}
            linkVisibility={
              hasHighlight
                ? (l: object) => {
                    const link = l as GraphLink;
                    const src = typeof link.source === "object" ? link.source.id : link.source;
                    const tgt = typeof link.target === "object" ? link.target.id : link.target;
                    return highlightedNodeIds.has(src) && highlightedNodeIds.has(tgt);
                  }
                : undefined
            }
            onNodeClick={handleNodeClick}
            onNodeHover={handleNodeHover}
            onBackgroundClick={handleBackgroundClick}
            backgroundColor="transparent"
          />
          {isEmpty && <GraphEmptyState onReset={handleResetFilters} />}
          <GraphMiniMap nodeCount={displayData.nodes.length} edgeCount={displayData.links.length} />
        </div>
        </div>
      </main>

      {/* Right Panel - Desktop: full-height, internally scrollable (hidden when embedded) */}
      {selectedNode && !embedded && (
        <aside className="hidden min-h-0 w-80 shrink-0 overflow-y-auto overscroll-y-contain lg:flex lg:flex-col">
          <GraphInfoPanel
            node={selectedNode}
            neighbors={neighbors}
            onClose={() => {
              setSelectedNode(null);
              setNeighbors([]);
              setHighlightedNodeIds(new Set());
            }}
          />
        </aside>
      )}

      {/* Mobile - Bottom Sheet (Explore page uses ExploreEntityPanel sheet when embedded) */}
      {!embedded && (
      <Sheet open={mobilePanelOpen && !!selectedNode} onOpenChange={(open) => !open && setMobilePanelOpen(false)}>
        <SheetContent side="bottom" className="h-[70vh] rounded-t-xl lg:hidden">
          {selectedNode && (
            <>
              <SheetHeader>
                <SheetTitle>
                  {formatGraphNodeDisplayName({
                    id: selectedNode.id,
                    type: selectedNode.type,
                    name: selectedNode.name,
                  })}
                </SheetTitle>
              </SheetHeader>
              <div className="mt-4 overflow-y-auto -mx-6 px-6">
                <GraphInfoPanel
                  node={selectedNode}
                  neighbors={neighbors}
                  onClose={() => {
                    setSelectedNode(null);
                    setNeighbors([]);
                    setHighlightedNodeIds(new Set());
                    setMobilePanelOpen(false);
                  }}
                />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      )}

      <GraphNodeTooltip node={hoveredNode} x={tooltipPos.x} y={tooltipPos.y} />
    </div>
  );
}
