"use client";

import { GraphLegendInteractive } from "@/components/graph/GraphLegendInteractive";
import { GraphStatsPanel } from "@/components/graph/GraphStatsPanel";
import { GraphToolbar } from "@/components/graph/GraphToolbar";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";
import { useExplore } from "@/contexts/ExploreContext";

export const GRAPH_EXPLORE_TYPE_OPTIONS = [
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

export interface GraphExploreStats {
  nodeCount: number;
  edgeCount: number;
  counts: Record<string, number>;
}

interface GraphExploreControlsProps {
  graphRef?: React.RefObject<{ resetView: () => void; focusSelected: () => void } | null>;
  stats: GraphExploreStats;
}

/** Shared graph filters, legend, and stats — used in desktop sidebar and mobile sheet. */
export function GraphExploreControls({ graphRef, stats }: GraphExploreControlsProps) {
  const { visibleTypes, toggleVisibleType, typeFilter, setTypeFilter, selectedEntity, focusProphetsCluster } =
    useExplore();

  const handleProphetsPreset = () => {
    focusProphetsCluster();
    setTimeout(() => graphRef?.current?.resetView?.(), 100);
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="w-full shrink-0 justify-start gap-2"
        onClick={handleProphetsPreset}
        title="Focus on Prophets cluster"
      >
        <Users className="h-3.5 w-3.5" />
        Prophets Cluster
      </Button>
      <div className="shrink-0">
        <GraphToolbar
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          onResetView={() => graphRef?.current?.resetView?.()}
          onFocusSelected={() => graphRef?.current?.focusSelected?.()}
          showRelationLabels={false}
          onToggleRelationLabels={() => {}}
          clusterMode={false}
          onToggleClusterMode={() => {}}
          selectedNodeId={selectedEntity?.id ?? null}
          typeOptions={GRAPH_EXPLORE_TYPE_OPTIONS}
        />
      </div>
      <div className="min-w-0 shrink-0">
        <GraphLegendInteractive visibleTypes={visibleTypes} onToggle={toggleVisibleType} />
      </div>
      <div className="min-w-0 shrink-0 pb-1">
        <GraphStatsPanel
          nodeCount={stats.nodeCount}
          edgeCount={stats.edgeCount}
          counts={stats.counts}
        />
      </div>
    </>
  );
}
