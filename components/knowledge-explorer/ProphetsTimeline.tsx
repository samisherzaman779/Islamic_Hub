"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, Users, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";

interface ProphetEvent {
  id: string;
  title: string;
  description?: string;
  type?: string;
  location?: string;
  quranRef?: { surah: number; ayah: number };
}

interface ProphetTimelineItem {
  id: string;
  name: string;
  arabic: string;
  order: number;
  era?: string;
  approximate?: string;
  qawm?: string;
  events: ProphetEvent[];
}

const EVENT_TYPE_COLORS: Record<string, string> = {
  revelation: "bg-blue-500/20 text-blue-700 dark:text-blue-300",
  miracle: "bg-amber-500/20 text-amber-700 dark:text-amber-300",
  trial: "bg-rose-500/20 text-rose-700 dark:text-rose-300",
  migration: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300",
  battle: "bg-red-500/20 text-red-700 dark:text-red-300",
  calling: "bg-violet-500/20 text-violet-700 dark:text-violet-300",
  death: "bg-slate-500/20 text-slate-700 dark:text-slate-300",
  other: "bg-muted",
};

export function ProphetsTimeline() {
  const [prophets, setProphets] = useState<ProphetTimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(["adam", "ibrahim", "musa", "prophet-muhammad"]));

  useEffect(() => {
    fetch("/api/prophets/timeline")
      .then((r) => r.json())
      .then((d) => setProphets(d.prophets ?? []))
      .catch(() => setProphets([]))
      .finally(() => setLoading(false));
  }, []);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="w-full p-4">
        <div className="max-w-2xl mx-auto animate-pulse space-y-4">
          <div className="h-6 w-48 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
          <div className="h-24 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4">
      <div className="max-w-2xl min-w-0 mx-auto">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Prophets Timeline
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            All 25 prophets mentioned in the Quran, ordered by prophetic lineage. Expand to see key events.
          </p>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
            <div className="space-y-4">
              {prophets.map((prophet) => {
                const isExpanded = expanded.has(prophet.id);
                return (
                  <div key={prophet.id} className="relative flex gap-4 pl-12">
                    <div className="absolute left-2 top-1.5 h-4 w-4 rounded-full bg-primary shrink-0" />
                    <Card
                      className={`flex-1 cursor-pointer transition-colors ${
                        isExpanded ? "border-primary/40" : "hover:border-primary/30"
                      }`}
                      onClick={() => toggleExpand(prophet.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 mb-1">
                          <button
                            className="p-0.5 rounded hover:bg-muted"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(prophet.id);
                            }}
                            aria-label={isExpanded ? "Collapse" : "Expand"}
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            )}
                          </button>
                          <Link
                            href={`/entity/${prophet.id}`}
                            className="font-semibold hover:text-primary hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {prophet.name}
                          </Link>
                          {prophet.approximate && (
                            <Badge variant="secondary" className="text-xs">
                              {prophet.approximate}
                            </Badge>
                          )}
                        </div>
                        {prophet.arabic && (
                          <p dir="rtl" lang="ar" className="font-arabic text-sm text-muted-foreground mb-1">
                            {prophet.arabic}
                          </p>
                        )}
                        {prophet.qawm && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                            <Users className="h-3.5 w-3.5" />
                            Sent to: {prophet.qawm}
                          </div>
                        )}
                        {isExpanded && prophet.events.length > 0 && (
                          <div className="mt-3 pt-3 border-t space-y-2">
                            {prophet.events.map((ev) => (
                              <div key={ev.id} className="text-sm">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium">{ev.title}</span>
                                  {ev.type && (
                                    <Badge variant="outline" className={`text-xs ${EVENT_TYPE_COLORS[ev.type] ?? ""}`}>
                                      {ev.type}
                                    </Badge>
                                  )}
                                </div>
                                {ev.description && (
                                  <p className="text-muted-foreground mt-0.5">{ev.description}</p>
                                )}
                                {ev.location && (
                                  <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                                    <MapPin className="h-3 w-3" />
                                    {ev.location}
                                  </div>
                                )}
                                {ev.quranRef && (
                                  <Link
                                    href={`/quran/surah/${ev.quranRef.surah}?ayah=${ev.quranRef.ayah}`}
                                    scroll={false}
                                    className="inline-block mt-1 text-xs text-primary hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    Quran {ev.quranRef.surah}:{ev.quranRef.ayah} →
                                  </Link>
                                )}
                              </div>
                            ))}
                            <Link
                              href={`/entity/${prophet.id}`}
                              className="inline-block mt-2 text-xs text-primary hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              View full profile →
                            </Link>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
    </div>
  );
}
