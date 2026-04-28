"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import {
  Network,
  Clock,
  MapPin,
  BookOpen,
  Tags,
  GitBranch,
} from "lucide-react";
import { KnowledgeExplorerGraph } from "@/components/knowledge-explorer/KnowledgeExplorerGraph";
import { KnowledgeExplorerTimeline } from "@/components/knowledge-explorer/KnowledgeExplorerTimeline";
import { IslamicMapView } from "@/components/knowledge-explorer/IslamicMapView";
import { StoryExplorer } from "@/components/knowledge-explorer/StoryExplorer";
import { KnowledgeTopicExplorer } from "@/components/knowledge-explorer/KnowledgeTopicExplorer";
import { RelationshipExplorer } from "@/components/knowledge-explorer/RelationshipExplorer";

const VIEWS = [
  { id: "graph", label: "Graph", icon: Network },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "map", label: "Map", icon: MapPin },
  { id: "story", label: "Story", icon: BookOpen },
  { id: "topics", label: "Topics", icon: Tags },
  { id: "relations", label: "Relations", icon: GitBranch },
] as const;

export function KnowledgeExplorerView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const viewParam = searchParams.get("view");
  const [activeView, setActiveView] = useState<(typeof VIEWS)[number]["id"]>("graph");

  useEffect(() => {
    if (viewParam && VIEWS.some((v) => v.id === viewParam)) {
      setActiveView(viewParam as (typeof VIEWS)[number]["id"]);
    }
  }, [viewParam]);

  const setView = (view: (typeof VIEWS)[number]["id"]) => {
    setActiveView(view);
    router.replace(`/knowledge-explorer?view=${view}`, { scroll: false });
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="shrink-0 border-b bg-background/95 backdrop-blur px-4 py-3 dark:border-white/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold sm:text-xl">Islamic Knowledge Explorer</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Explore through graph, timeline, map, stories & topics
            </p>
          </div>
        </div>

        {/* View switcher */}
        <Tabs value={activeView} onValueChange={(v) => setView(v as (typeof VIEWS)[number]["id"])} className="mt-3 flex flex-col flex-1 min-h-0">
          <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/50 p-1 shrink-0">
            {VIEWS.map((v) => {
              const Icon = v.icon;
              return (
                <TabsTrigger
                  key={v.id}
                  value={v.id}
                  className="gap-1.5 text-xs sm:text-sm"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {v.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="mt-3 flex-1 min-h-0 overflow-hidden">
            <TabsContent value="graph" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <KnowledgeExplorerGraph />
              </motion.div>
            </TabsContent>
            <TabsContent value="timeline" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <KnowledgeExplorerTimeline />
              </motion.div>
            </TabsContent>
            <TabsContent value="map" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <IslamicMapView />
              </motion.div>
            </TabsContent>
            <TabsContent value="story" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <StoryExplorer />
              </motion.div>
            </TabsContent>
            <TabsContent value="topics" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <KnowledgeTopicExplorer />
              </motion.div>
            </TabsContent>
            <TabsContent value="relations" className="mt-0 h-full data-[state=inactive]:hidden">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="h-full">
                <RelationshipExplorer />
              </motion.div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
