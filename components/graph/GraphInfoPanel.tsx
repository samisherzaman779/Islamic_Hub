"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatGraphNodeDisplayName } from "@/lib/islamic/salawat";
import { ensureQuranReaderDeepLink } from "@/lib/references/quran-links";

export interface NeighborInfo {
  id: string;
  name: string;
  type: string;
  relation: string;
  href?: string;
}

interface GraphInfoPanelProps {
  node: {
    id: string;
    name: string;
    type: string;
    arabic?: string;
    href?: string;
  };
  neighbors: NeighborInfo[];
  onClose: () => void;
}

export function GraphInfoPanel({ node, neighbors, onClose }: GraphInfoPanelProps) {
  const byRelation = neighbors.reduce<Record<string, NeighborInfo[]>>((acc, n) => {
    const r = n.relation || "related";
    if (!acc[r]) acc[r] = [];
    acc[r].push(n);
    return acc;
  }, {});

  return (
    <Card className="border-primary/20 dark:border-primary/30 h-full flex flex-col min-h-0 overflow-hidden">
      <div className="flex items-center justify-between p-3 border-b shrink-0">
        <h3 className="font-semibold text-sm">Entity details</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <CardContent className="p-4 space-y-4">
          <div>
            <h2 className="font-semibold text-lg">
              {formatGraphNodeDisplayName({ id: node.id, type: node.type, name: node.name })}
            </h2>
            {node.arabic && (
              <p className="text-sm text-muted-foreground font-arabic mt-0.5" dir="rtl">
                {node.id === "prophet-muhammad" ? `${node.arabic} ${"\uFDFA"}` : node.arabic}
              </p>
            )}
            <p className="text-xs text-muted-foreground capitalize mt-1">
              Type: {node.type.replace(/_/g, " ")}
            </p>
          </div>

          {Object.keys(byRelation).length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium">Connections</h4>
              {Object.entries(byRelation).map(([relation, items]) => (
                <div key={relation}>
                  <p className="text-xs text-muted-foreground capitalize mb-1">
                    {relation.replace(/_/g, " ")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((n) =>
                      n.href ? (
                        <Link
                          key={n.id}
                          href={ensureQuranReaderDeepLink(n.href)}
                          scroll={false}
                          className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/80 transition-colors"
                        >
                          {formatGraphNodeDisplayName({
                            id: n.id,
                            type: n.type,
                            name: n.name,
                          })}
                        </Link>
                      ) : (
                        <span
                          key={n.id}
                          className="text-xs px-2 py-1 rounded-md bg-muted"
                        >
                          {formatGraphNodeDisplayName({
                            id: n.id,
                            type: n.type,
                            name: n.name,
                          })}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {node.href && (
            <Link
              href={ensureQuranReaderDeepLink(node.href)}
              scroll={false}
              className="inline-flex items-center text-sm font-medium text-primary hover:underline"
            >
              View full details →
            </Link>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
