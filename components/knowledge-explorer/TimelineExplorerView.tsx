"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Users } from "lucide-react";
import { KnowledgeExplorerTimeline } from "./KnowledgeExplorerTimeline";
import { ProphetsTimeline } from "./ProphetsTimeline";

export function TimelineExplorerView() {
  const [subView, setSubView] = useState<"prophets" | "history">("prophets");

  return (
    <div className="flex min-h-0 w-full max-lg:flex-none flex-1 flex-col max-lg:min-h-min lg:min-h-0">
      <Tabs
        value={subView}
        onValueChange={(v) => setSubView(v as typeof subView)}
        className="flex min-h-0 w-full max-lg:flex-none flex-1 flex-col max-lg:min-h-min lg:min-h-0"
      >
        <TabsList className="shrink-0 w-fit mb-2 mx-4 mt-2">
          <TabsTrigger value="prophets" className="gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Prophets
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            Islamic History
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="prophets"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <ProphetsTimeline />
        </TabsContent>
        <TabsContent
          value="history"
          className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden"
        >
          <KnowledgeExplorerTimeline />
        </TabsContent>
      </Tabs>
    </div>
  );
}
