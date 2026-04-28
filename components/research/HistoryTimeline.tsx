"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Swords } from "lucide-react";
import Link from "next/link";
import { PROPHET_MUHAMMAD_EN, SALAWAT } from "@/lib/islamic/salawat";

const TIMELINE_EVENTS = [
  { year: 610, title: "First Revelation", desc: "Revelation of Quran begins at Cave Hira", type: "revelation" },
  { year: 613, title: "Public Da'wah", desc: `The Prophet ${SALAWAT} begins public preaching in Mecca`, type: "event" },
  { year: 622, title: "Hijrah", desc: "Migration to Medina", type: "event" },
  { year: 624, title: "Battle of Badr", desc: "First major battle", type: "battle", id: "battle-of-badr" },
  { year: 625, title: "Battle of Uhud", desc: "Battle at Mount Uhud", type: "battle", id: "battle-of-uhud" },
  { year: 627, title: "Battle of the Trench", desc: "Siege of Medina", type: "battle", id: "battle-of-the-trench" },
  { year: 630, title: "Conquest of Mecca", desc: "Peaceful conquest of Mecca", type: "event" },
  { year: 632, title: "Farewell Pilgrimage", desc: `Last Hajj of the Prophet ${SALAWAT}`, type: "event" },
  { year: 632, title: "Passing of the Prophet", desc: `${PROPHET_MUHAMMAD_EN} passes away`, type: "event" },
];

export function HistoryTimeline() {
  const [selected, setSelected] = useState<typeof TIMELINE_EVENTS[0] | null>(null);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-4 p-4">
      {/* Center - Timeline */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Swords className="h-5 w-5 text-primary" />
            Islamic History Timeline
          </h2>
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
            <div className="space-y-6">
              {TIMELINE_EVENTS.map((event) => (
                <div key={event.year + event.title} className="relative flex gap-4 pl-12">
                  <div className="absolute left-2 top-1.5 h-4 w-4 rounded-full bg-primary shrink-0" />
                  <Card
                    className={`flex-1 cursor-pointer transition-colors ${
                      selected === event ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                    }`}
                    onClick={() => setSelected(event)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-primary">{event.year}</span>
                        <Badge variant={event.type === "battle" ? "destructive" : "secondary"} className="text-xs">
                          {event.type === "battle" ? "Battle" : event.type === "revelation" ? "Revelation" : "Event"}
                        </Badge>
                      </div>
                      <h3 className="font-semibold">{event.title}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{event.desc}</p>
                      {event.id && (
                        <Link
                          href={`/explore?view=graph&entity=${event.id}`}
                          className="inline-block mt-2 text-xs text-primary hover:underline"
                        >
                          View in Knowledge Graph →
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Right - Event details placeholder */}
      <aside className="hidden xl:flex flex-col w-80 shrink-0">
        {selected && (
          <Card className="border-primary/20 dark:border-primary/30">
            <CardContent className="p-4">
              <h3 className="font-semibold mb-2">{selected.title}</h3>
              <p className="text-sm text-muted-foreground">{selected.desc}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Participants, locations, and related ayahs can be explored via the Knowledge Graph.
              </p>
            </CardContent>
          </Card>
        )}
      </aside>
    </div>
  );
}
