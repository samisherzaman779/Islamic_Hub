"use client";

import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface GraphDeepLinkBannerProps {
  entityName: string;
  onReset: () => void;
}

export function GraphDeepLinkBanner({ entityName, onReset }: GraphDeepLinkBannerProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-primary/5 px-4 py-2.5">
      <p className="text-sm">
        <span className="text-muted-foreground">Focused on:</span>{" "}
        <span className="font-medium">{entityName}</span>
      </p>
      <Button variant="ghost" size="sm" onClick={onReset} className="shrink-0 h-8">
        <X className="h-4 w-4 mr-1" />
        Reset Graph
      </Button>
    </div>
  );
}
