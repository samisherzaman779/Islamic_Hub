"use client";

import { cn } from "@/lib/utils";

const LEGEND_ITEMS = [
  { type: "prophet", label: "Prophets", color: "hsl(180 70% 45%)" },
  { type: "sahabi", label: "Sahaba", color: "hsl(var(--primary))" },
  { type: "ahl_al_bayt", label: "Ahl al-Bayt", color: "hsl(280 70% 50%)" },
  { type: "battle", label: "Battles", color: "hsl(0 70% 50%)" },
  { type: "location", label: "Locations", color: "hsl(200 70% 50%)" },
  { type: "quran", label: "Quran", color: "hsl(150 70% 45%)" },
  { type: "hadith", label: "Hadith", color: "hsl(40 70% 50%)" },
  { type: "scholar", label: "Scholars", color: "hsl(320 70% 50%)" },
  { type: "topic", label: "Topics", color: "hsl(45 70% 50%)" },
];

interface GraphLegendInteractiveProps {
  visibleTypes: Set<string>;
  onToggle: (type: string) => void;
}

export function GraphLegendInteractive({ visibleTypes, onToggle }: GraphLegendInteractiveProps) {
  return (
    <div className="rounded-lg border bg-card/95 backdrop-blur px-3 py-2.5 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground mb-2">Node types (click to toggle)</p>
      <div className="space-y-1.5">
        {LEGEND_ITEMS.map(({ type, label, color }) => {
          const checked = visibleTypes.has(type);
          return (
            <button
              key={type}
              type="button"
              onClick={() => onToggle(type)}
              className={cn(
                "flex items-center gap-2 w-full text-left rounded-md px-2 py-1.5 text-xs transition-colors",
                checked ? "hover:bg-muted/60" : "opacity-50 hover:opacity-70"
              )}
            >
              <span
                className={cn(
                  "h-3 w-3 rounded-full shrink-0 border border-background shadow-sm",
                  !checked && "opacity-50"
                )}
                style={{ backgroundColor: checked ? color : "transparent" }}
              />
              <span className={cn(!checked && "line-through")}>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
