"use client";

interface GraphMiniMapProps {
  nodeCount: number;
  edgeCount: number;
}

export function GraphMiniMap({ nodeCount, edgeCount }: GraphMiniMapProps) {
  return (
    <div className="absolute bottom-4 right-4 z-20 rounded-lg border bg-card/95 backdrop-blur px-3 py-2 shadow-md">
      <p className="text-xs font-medium text-muted-foreground">
        {nodeCount} nodes · {edgeCount} links
      </p>
    </div>
  );
}
