"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronDown, ChevronUp, Search, MousePointer, Network } from "lucide-react";

const STEPS = [
  { icon: Search, text: "Search for an entity" },
  { icon: MousePointer, text: "Click nodes to explore relationships" },
  { icon: Network, text: "Discover connections between Quran, Hadith, and Islamic history" },
];

const STEPS_EMBEDDED = [
  { icon: Search, text: "Use the search above to find entities" },
  { icon: MousePointer, text: "Click nodes to explore relationships" },
  { icon: Network, text: "Discover connections between Quran, Hadith, and Islamic history" },
];

export function GraphOnboarding({ embedded }: { embedded?: boolean }) {
  const steps = embedded ? STEPS_EMBEDDED : STEPS;
  /** Embedded on Explore: start collapsed on small screens so the graph gets space; expand from `md` up. */
  const [expanded, setExpanded] = useState(!embedded);

  useEffect(() => {
    if (!embedded) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setExpanded(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [embedded]);

  return (
    <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between p-3 text-left hover:bg-muted/50 transition-colors sm:p-4"
      >
        <h3 className="text-sm font-semibold sm:text-base">What is the Islamic Knowledge Graph?</h3>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>
      {expanded && (
        <CardContent className="pt-0 pb-3 sm:pb-4">
          <p className="text-sm text-muted-foreground mb-3 sm:mb-4">
            An interactive network connecting Quran, Hadith, Sahaba, Ahl al-Bayt, battles, and locations.
            Explore how Islamic knowledge entities relate to each other.
          </p>
          <ol className="space-y-3">
            {steps.map(({ icon: Icon, text }, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium">
                  {i + 1}
                </span>
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-sm text-muted-foreground">{text}</span>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      )}
    </Card>
  );
}
