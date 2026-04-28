"use client";

import { Button } from "@/components/ui/button";
import { FilterX } from "lucide-react";

interface GraphEmptyStateProps {
  onReset: () => void;
}

export function GraphEmptyState({ onReset }: GraphEmptyStateProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-10 rounded-xl">
      <FilterX className="h-12 w-12 text-muted-foreground mb-3" />
      <p className="text-sm font-medium text-muted-foreground text-center px-4">
        No entities match the selected filters
      </p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onReset}>
        Reset filters
      </Button>
    </div>
  );
}
