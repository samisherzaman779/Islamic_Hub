"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  sortTimelineEvents,
  type TimelineEventRow,
} from "@/lib/timeline/sort-timeline-events";

export type TimelineEvent = TimelineEventRow;

interface TimelineProps {
  events: TimelineEventRow[];
  title?: string;
  variant?: "card" | "embedded";
  className?: string;
}

function stableKey(item: TimelineEvent, index: number): string {
  return item.id ?? `${item.year}-${item.event.slice(0, 32)}-${index}`;
}

export function Timeline({
  events,
  title = "Timeline",
  variant = "card",
  className,
}: TimelineProps) {
  const sorted = useMemo(() => sortTimelineEvents(events), [events]);

  if (!sorted || sorted.length === 0) return null;

  const inner = (
    <>
      {variant === "embedded" && (
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">{title}</h3>
      )}
      <div className="relative">
        <div
          className="absolute left-2 sm:left-3 top-0 bottom-0 w-px bg-border"
          aria-hidden
        />
        <ul className="space-y-4 sm:space-y-6 list-none m-0 p-0" role="list">
          {sorted.map((item, i) => (
            <li key={stableKey(item, i)} className="relative flex gap-3 sm:gap-4 min-w-0">
              <div
                className={cn(
                  "absolute left-2 sm:left-3 top-1.5 sm:top-2 h-2.5 w-2.5 sm:h-3 sm:w-3 -translate-x-1/2 rounded-full shrink-0",
                  "bg-primary ring-4 ring-background dark:ring-background"
                )}
                aria-hidden
              />
              <div className="ml-7 sm:ml-10 flex-1 min-w-0 pb-4 sm:pb-6">
                <span className="font-semibold text-primary text-sm sm:text-base break-words">
                  {item.year}
                </span>
                <p
                  className="mt-1 text-sm sm:text-base text-muted-foreground break-words"
                  dir="auto"
                >
                  {item.event}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );

  if (variant === "embedded") {
    return (
      <div
        className={cn("pt-1 border-t border-border/60 mt-4", className)}
        aria-label={title}
      >
        {inner}
      </div>
    );
  }

  return (
    <Card
      className={cn("border-primary/20 dark:border-primary/30 overflow-hidden", className)}
    >
      <CardHeader className="px-4 py-4 sm:px-6 sm:py-6">
        <h2 className="text-base sm:text-xl font-semibold">{title}</h2>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-6 sm:pb-6 pt-0">{inner}</CardContent>
    </Card>
  );
}
