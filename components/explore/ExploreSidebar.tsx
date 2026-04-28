"use client";

import { useExplore } from "@/contexts/ExploreContext";
import { GraphExploreControls, type GraphExploreStats } from "./GraphExploreControls";

interface ExploreSidebarProps {
  graphRef?: React.RefObject<{ resetView: () => void; focusSelected: () => void } | null>;
  graphStats: GraphExploreStats;
}

export function ExploreSidebar({ graphRef, graphStats }: ExploreSidebarProps) {
  const { view } = useExplore();

  if (view !== "graph") return null;

  return (
    <aside className="hidden h-full min-h-0 max-h-full w-56 shrink-0 overflow-hidden lg:flex lg:flex-col">
      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] [scrollbar-gutter:stable] pr-1"
        role="region"
        aria-label="Graph filters and statistics"
      >
        <GraphExploreControls graphRef={graphRef} stats={graphStats} />
      </div>
    </aside>
  );
}
