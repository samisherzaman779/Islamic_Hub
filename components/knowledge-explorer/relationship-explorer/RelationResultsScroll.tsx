"use client";

import Link from "next/link";
import { ArrowRight, Check, Copy, Network } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { RelationExplorerRow } from "@/lib/explore/relation-neighbors";
import { RE_RESULTS_CARD_CLASS, RE_RESULTS_LIST_BODY_CLASS } from "@/lib/explore/relationship-explorer-ui";
import { cn } from "@/lib/utils";
import { ensureQuranReaderDeepLink } from "@/lib/references/quran-links";

interface RelationResultsScrollProps {
  results: RelationExplorerRow[];
  copied: boolean;
  onViewOnGraph: () => void;
  onCopyLink: () => void;
  className?: string;
}

/**
 * Fixed-height card (h-80 / sm:h-96); toolbar fixed, list scrolls inside.
 */
export function RelationResultsScroll({
  results,
  copied,
  onViewOnGraph,
  onCopyLink,
  className,
}: RelationResultsScrollProps) {
  if (results.length === 0) return null;

  const count = results.length;

  return (
    <Card
      className={cn(
        RE_RESULTS_CARD_CLASS,
        className
      )}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-card px-4 py-3">
        <h3 className="font-semibold">
          Results <span className="text-muted-foreground">({count})</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1 text-xs" onClick={onViewOnGraph}>
            <Network className="h-3.5 w-3.5" />
            View on graph
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1 text-xs" onClick={onCopyLink}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy link"}
          </Button>
        </div>
      </div>
      <div className={RE_RESULTS_LIST_BODY_CLASS}>
        <ul className="space-y-2" role="list" aria-label="Related entities">
          {results.map((r, i) => (
            <li key={`${r.name}-${r.hop}-${i}`} className="flex flex-wrap items-baseline gap-2">
              <span className="text-xs text-muted-foreground">{r.relation}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
              {r.href ? (
                <Link
                  href={ensureQuranReaderDeepLink(r.href)}
                  scroll={false}
                  className="text-sm text-primary hover:underline"
                >
                  {r.name}
                </Link>
              ) : (
                <span className="text-sm">{r.name}</span>
              )}
              <span className="text-xs text-muted-foreground">({r.type})</span>
              {r.hop === 2 && r.via && (
                <span className="text-xs text-muted-foreground">via {r.via}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
