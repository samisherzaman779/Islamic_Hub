"use client";

import { useEffect, useState } from "react";
import { formatGraphNodeDisplayName } from "@/lib/islamic/salawat";

interface GraphNodeTooltipProps {
  node: { id: string; name: string; type: string; arabic?: string } | null;
  x: number;
  y: number;
}

export function GraphNodeTooltip({ node, x, y }: GraphNodeTooltipProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || !node) return null;

  return (
    <div
      className="fixed z-[100] pointer-events-none rounded-lg border bg-card shadow-lg px-3 py-2 max-w-[220px] animate-in fade-in-0 zoom-in-95 duration-150"
      style={{ left: x + 12, top: y + 12 }}
    >
      <p className="font-semibold text-sm">
        {formatGraphNodeDisplayName({ id: node.id, type: node.type, name: node.name })}
      </p>
      {node.arabic && (
        <p className="text-xs text-muted-foreground font-arabic mt-0.5" dir="rtl">
          {node.id === "prophet-muhammad" ? `${node.arabic} ${"\uFDFA"}` : node.arabic}
        </p>
      )}
      <p className="text-xs text-muted-foreground capitalize mt-1">
        {node.type.replace(/_/g, " ")}
      </p>
    </div>
  );
}
