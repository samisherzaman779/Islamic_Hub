"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Users } from "lucide-react";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ISLAMIC_HISTORY_TIMELINE,
  getGraphEntityIdForTimelineRow,
  type IslamicHistoryEvent,
} from "@/lib/references/islamic-history-timeline";
import { ensureQuranReaderDeepLink } from "@/lib/references/quran-links";

function TimelineEventLinks({ event }: { event: IslamicHistoryEvent }) {
  const graphId = getGraphEntityIdForTimelineRow(event);
  return (
    <div className="flex flex-col gap-2 mt-3">
      {graphId && (
        <Link
          href={`/explore?view=graph&entity=${encodeURIComponent(graphId)}`}
          scroll={false}
          className="text-xs text-primary hover:underline inline-flex items-center gap-1"
        >
          View in Knowledge Graph →
        </Link>
      )}
      {graphId && (
        <Link
          href={`/entity/${encodeURIComponent(graphId)}`}
          scroll={false}
          className="text-xs text-muted-foreground hover:text-primary hover:underline"
        >
          Open related profile →
        </Link>
      )}
      {event.primaryLink && (
        <Link
          href={ensureQuranReaderDeepLink(event.primaryLink.href)}
          scroll={false}
          className="text-xs font-medium text-primary hover:underline"
        >
          {event.primaryLink.label}
        </Link>
      )}
    </div>
  );
}

function TimelineEventDetail({ event }: { event: IslamicHistoryEvent }) {
  return (
    <>
      <p className="text-sm text-muted-foreground mb-3">{event.desc}</p>
      {event.location && (
        <div className="flex items-start gap-2 mb-2">
          <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <span className="text-sm">{event.location}</span>
        </div>
      )}
      {event.participants && event.participants.length > 0 && (
        <div className="flex items-start gap-2">
          <Users className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <div className="text-sm flex flex-wrap gap-1">
            {event.participants.map((p) => (
              <span key={p} className="inline-block px-2 py-0.5 rounded bg-muted">
                {p}
              </span>
            ))}
          </div>
        </div>
      )}
      <TimelineEventLinks event={event} />
    </>
  );
}

export function KnowledgeExplorerTimeline() {
  const [selected, setSelected] = useState<IslamicHistoryEvent | null>(null);
  const [isLg, setIsLg] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsLg(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const sheetOpen = Boolean(selected) && !isLg;

  return (
    <div className="flex flex-col gap-4 p-4 w-full lg:flex-row lg:items-start">
      <main className="min-w-0 flex-1">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Islamic History Timeline
          </h2>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" aria-hidden />
            <div className="space-y-6">
              {ISLAMIC_HISTORY_TIMELINE.map((event) => {
                const isSelected = selected?.id === event.id;
                return (
                  <div key={event.id} className="relative flex gap-4 pl-12">
                    <div
                      className="absolute left-2 top-1.5 h-4 w-4 rounded-full bg-primary shrink-0"
                      aria-hidden
                    />
                    <Card
                      className={`flex-1 cursor-pointer transition-colors min-w-0 ${
                        isSelected ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                      }`}
                      onClick={() => setSelected(event)}
                    >
                      <CardContent className="p-4">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-bold text-primary">{event.year}</span>
                          <Badge
                            variant={event.type === "battle" ? "destructive" : "secondary"}
                            className="text-xs"
                          >
                            {event.type === "battle"
                              ? "Battle"
                              : event.type === "revelation"
                                ? "Revelation"
                                : "Event"}
                          </Badge>
                        </div>
                        <h3 className="font-semibold">{event.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{event.desc}</p>
                        {event.location && (
                          <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="break-words">{event.location}</span>
                          </div>
                        )}
                        {event.participants && event.participants.length > 0 && (
                          <div className="flex items-start gap-1.5 mt-1 text-xs text-muted-foreground">
                            <Users className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                            <span className="break-words">{event.participants.join(", ")}</span>
                          </div>
                        )}
                        <div onClick={(e) => e.stopPropagation()} className="mt-2">
                          <TimelineEventLinks event={event} />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {selected && (
        <aside className="hidden lg:flex flex-col w-80 shrink-0 min-h-0">
          <Card className="border-primary/20 dark:border-primary/30 sticky top-4">
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2">{selected.title}</h3>
              <TimelineEventDetail event={selected} />
            </CardContent>
          </Card>
        </aside>
      )}

      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[88vh] overflow-y-auto lg:hidden rounded-t-xl"
        >
          {selected && (
            <>
              <SheetHeader className="text-left space-y-1 pr-8">
                <SheetTitle>{selected.title}</SheetTitle>
                <SheetDescription className="text-muted-foreground">
                  {selected.year} CE —{" "}
                  {selected.type === "battle"
                    ? "Battle"
                    : selected.type === "revelation"
                      ? "Revelation"
                      : "Event"}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4">
                <TimelineEventDetail event={selected} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
