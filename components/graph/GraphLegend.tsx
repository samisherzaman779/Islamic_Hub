"use client";

const LEGEND_ITEMS = [
  { type: "sahabi", label: "Sahaba", color: "hsl(var(--primary))" },
  { type: "ahl_al_bayt", label: "Ahl al-Bayt", color: "hsl(280 70% 50%)" },
  { type: "battle", label: "Battles", color: "hsl(0 70% 50%)" },
  { type: "location", label: "Locations", color: "hsl(200 70% 50%)" },
  { type: "quran", label: "Quran", color: "hsl(150 70% 45%)" },
  { type: "hadith", label: "Hadith", color: "hsl(40 70% 50%)" },
  { type: "scholar", label: "Scholars", color: "hsl(320 70% 50%)" },
  { type: "topic", label: "Topics", color: "hsl(45 70% 50%)" },
];

export function GraphLegend() {
  return (
    <div className="rounded-lg border bg-card/80 backdrop-blur px-3 py-2">
      <p className="text-xs font-medium text-muted-foreground mb-2">Node types</p>
      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {LEGEND_ITEMS.map(({ type, label, color }) => (
          <div key={type} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: color }}
            />
            <span className="text-xs">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
