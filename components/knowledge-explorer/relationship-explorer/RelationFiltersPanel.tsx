"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  RE_FILTER_CONTAINER_CLASS,
  RE_FILTER_SCROLL_CLASS,
} from "@/lib/explore/relationship-explorer-ui";

export interface RelationFilterChip {
  relation: string;
  count: number;
}

interface RelationFiltersPanelProps {
  chips: RelationFilterChip[];
  selectedRelation: string;
  onToggle: (relation: string) => void;
  formatLabel: (relation: string) => string;
  className?: string;
}

export function RelationFiltersPanel({
  chips,
  selectedRelation,
  onToggle,
  formatLabel,
  className,
}: RelationFiltersPanelProps) {
  if (chips.length === 0) return null;

  return (
    <div className={cn("min-w-0", className)}>
      <span className="mb-2 block text-sm font-medium">Filter by relation (optional)</span>
      <div className={RE_FILTER_CONTAINER_CLASS}>
        <div className={RE_FILTER_SCROLL_CLASS}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Relation filters">
          {chips.map(({ relation, count }) => (
            <Button
              key={relation}
              type="button"
              variant={selectedRelation === relation ? "default" : "outline"}
              size="sm"
              className="text-xs"
              onClick={() => onToggle(relation)}
            >
              {formatLabel(relation)}
              <span className="ml-1 text-[10px] opacity-70">({count})</span>
            </Button>
          ))}
          </div>
        </div>
      </div>
    </div>
  );
}
