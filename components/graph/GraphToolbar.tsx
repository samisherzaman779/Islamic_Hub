"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RotateCcw, Focus, Tag, LayoutGrid, ChevronDown } from "lucide-react";

export interface GraphToolbarProps {
  typeFilter: string;
  onTypeFilterChange: (v: string) => void;
  onResetView: () => void;
  onFocusSelected: () => void;
  showRelationLabels: boolean;
  onToggleRelationLabels: () => void;
  clusterMode: boolean;
  onToggleClusterMode: () => void;
  selectedNodeId: string | null;
  typeOptions: Array<{ value: string; label: string }>;
}

export function GraphToolbar({
  typeFilter,
  onTypeFilterChange,
  onResetView,
  onFocusSelected,
  showRelationLabels,
  onToggleRelationLabels,
  clusterMode,
  onToggleClusterMode,
  selectedNodeId,
  typeOptions,
}: GraphToolbarProps) {
  return (
    <div className="space-y-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="w-full justify-between h-9">
            <span className="capitalize">
              {typeOptions.find((o) => o.value === typeFilter)?.label ?? "All types"}
            </span>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          {typeOptions.map((o) => (
            <DropdownMenuItem
              key={o.value}
              onClick={() => onTypeFilterChange(o.value)}
            >
              {o.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex flex-wrap gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2"
          onClick={onResetView}
          title="Reset view"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2"
          onClick={onFocusSelected}
          disabled={!selectedNodeId}
          title="Focus selected node"
        >
          <Focus className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant={showRelationLabels ? "secondary" : "outline"}
          size="sm"
          className="h-8 px-2"
          onClick={onToggleRelationLabels}
          title="Toggle relation labels"
        >
          <Tag className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant={clusterMode ? "secondary" : "outline"}
          size="sm"
          className="h-8 px-2"
          onClick={onToggleClusterMode}
          title="Cluster mode"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
