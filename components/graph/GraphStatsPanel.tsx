"use client";

import { Card, CardContent } from "@/components/ui/card";

interface GraphStatsPanelProps {
  nodeCount: number;
  edgeCount: number;
  counts: Record<string, number>;
}

const LABELS: Record<string, string> = {
  prophet: "Prophets",
  sahabi: "Sahaba",
  ahl_al_bayt: "Ahl al-Bayt",
  battle: "Battles",
  location: "Locations",
  quran: "Quran",
  hadith: "Hadith",
  scholar: "Scholars",
  topic: "Topics",
};

export function GraphStatsPanel({ nodeCount, edgeCount, counts }: GraphStatsPanelProps) {
  const breakdown = Object.entries(counts)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-primary/10 p-3 text-center">
            <p className="text-2xl font-bold text-primary">{nodeCount}</p>
            <p className="text-xs text-muted-foreground">Nodes</p>
          </div>
          <div className="rounded-lg bg-primary/10 p-3 text-center">
            <p className="text-2xl font-bold text-primary">{edgeCount}</p>
            <p className="text-xs text-muted-foreground">Relations</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Breakdown</p>
          <div className="space-y-1.5">
            {breakdown.map(([type, count]) => (
              <div key={type} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{LABELS[type] ?? type}</span>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
