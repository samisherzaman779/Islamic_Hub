"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  formatGraphNodeDisplayName,
  honorProphetMuhammadFull,
} from "@/lib/islamic/salawat";
import { ensureQuranReaderDeepLink } from "@/lib/references/quran-links";

interface GraphNode {
  id: string;
  type: string;
  name: string;
  arabic?: string;
  href?: string;
}

interface GraphRelation {
  source: string;
  relation: string;
  target: string;
}

interface NeighborsResponse {
  nodes: GraphNode[];
  edges: GraphRelation[];
}

interface GraphRelationsProps {
  sahabiId: string;
  battles?: string[];
  hadithNarrated?: number;
}

export function GraphRelations({
  sahabiId,
  battles = [],
  hadithNarrated,
}: GraphRelationsProps) {
  const [neighbors, setNeighbors] = useState<NeighborsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/graph?neighbors=${encodeURIComponent(sahabiId)}&depth=1`)
      .then((res) => res.json())
      .then((data: NeighborsResponse) => setNeighbors(data))
      .catch(() => setNeighbors({ nodes: [], edges: [] }))
      .finally(() => setLoading(false));
  }, [sahabiId]);

  const people = neighbors?.nodes.filter(
    (n) => n.type === "sahabi" || n.type === "ahl_al_bayt"
  ) ?? [];
  const battleNodes = neighbors?.nodes.filter((n) => n.type === "battle") ?? [];

  if (loading) return null;

  const hasContent =
    people.length > 0 ||
    battleNodes.length > 0 ||
    battles.length > 0 ||
    (hadithNarrated != null && hadithNarrated > 0);

  if (!hasContent) return null;

  return (
    <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
      <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
        <h2 className="text-base sm:text-lg font-semibold">From Knowledge Graph</h2>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0 space-y-4">
        {people.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-2">Related People</h3>
            <div className="flex flex-wrap gap-2">
              {people.map((n) => (
                <Link key={n.id} href={ensureQuranReaderDeepLink(n.href ?? "#")} scroll={false}>
                  <Badge
                    variant="secondary"
                    className="hover:bg-primary/20 cursor-pointer transition-colors"
                  >
                    {formatGraphNodeDisplayName({
                      id: n.id,
                      type: n.type,
                      name: n.name,
                    })}
                  </Badge>
                </Link>
              ))}
            </div>
          </div>
        )}

        {(battleNodes.length > 0 || battles.length > 0) && (
          <div>
            <h3 className="text-sm font-medium mb-2">Battles</h3>
            <div className="flex flex-wrap gap-2">
              {(battleNodes.length > 0 ? battleNodes.map((n) => n.name) : battles).map(
                (b) => (
                  <Badge key={b} variant="outline">
                    {honorProphetMuhammadFull(b)}
                  </Badge>
                )
              )}
            </div>
          </div>
        )}

        {hadithNarrated != null && hadithNarrated > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-2">Hadith Narrated</h3>
            <p className="text-sm text-muted-foreground">{hadithNarrated} hadiths</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
