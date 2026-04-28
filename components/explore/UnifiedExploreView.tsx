"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import {
  Network,
  Clock,
  MapPin,
  BookOpen,
  Tags,
  GitBranch,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useExplore } from "@/contexts/ExploreContext";
import { ExploreSearch } from "./ExploreSearch";
import { ExploreSidebar } from "./ExploreSidebar";
import { ExploreEntityPanel } from "./ExploreEntityPanel";
import { ISLAMIC_LOCATIONS } from "@/lib/data/islamic-locations";
import { cn } from "@/lib/utils";
import { GraphExploreControls, type GraphExploreStats } from "./GraphExploreControls";
import dynamic from "next/dynamic";

const ExploreGraphView = dynamic(
  () => import("@/components/graph/KnowledgeGraphView").then((m) => ({ default: m.KnowledgeGraphView })),
  { ssr: false }
);

const ExploreTimelineView = dynamic(
  () => import("@/components/knowledge-explorer/TimelineExplorerView").then((m) => ({ default: m.TimelineExplorerView })),
  { ssr: false }
);

const ExploreMapView = dynamic(
  () => import("@/components/knowledge-explorer/IslamicMapView").then((m) => ({ default: m.IslamicMapView })),
  { ssr: false }
);

const ExploreStoriesView = dynamic(
  () => import("@/components/knowledge-explorer/StoryExplorer").then((m) => ({ default: m.StoryExplorer })),
  { ssr: false }
);

const ExploreTopicsView = dynamic(
  () => import("@/components/knowledge-explorer/KnowledgeTopicExplorer").then((m) => ({ default: m.KnowledgeTopicExplorer })),
  { ssr: false }
);

const ExploreRelationsView = dynamic(
  () => import("@/components/knowledge-explorer/RelationshipExplorer").then((m) => ({ default: m.RelationshipExplorer })),
  { ssr: false }
);

const VIEWS = [
  { id: "graph" as const, label: "Graph", icon: Network },
  { id: "timeline" as const, label: "Timeline", icon: Clock },
  { id: "map" as const, label: "Map", icon: MapPin },
  { id: "stories" as const, label: "Stories", icon: BookOpen },
  { id: "topics" as const, label: "Topics", icon: Tags },
  { id: "relations" as const, label: "Relations", icon: GitBranch },
];

export function UnifiedExploreView() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isNarrowViewport, setIsNarrowViewport] = useState(false);

  const {
    view,
    setView,
    setSelectedEntity,
    selectedEntity,
    visibleTypes,
    toggleVisibleType,
    typeFilter,
    setTypeFilter,
    syncFromUrl,
  } = useExplore();
  const graphControlRef = useRef<{ resetView: () => void; focusSelected: () => void } | null>(null);
  const [graphControlsOpen, setGraphControlsOpen] = useState(false);
  const [graphStats, setGraphStats] = useState<GraphExploreStats>({
    nodeCount: 0,
    edgeCount: 0,
    counts: {},
  });

  /** Stable ref so KnowledgeGraphView deep-link effect does not re-run every parent render */
  const handleGraphEntitySelect = useCallback(
    (e: { id: string; type: string; name: string; arabic?: string; href?: string } | null) => {
      setSelectedEntity(
        e ? { id: e.id, type: e.type, name: e.name, arabic: e.arabic, href: e.href } : null
      );
    },
    [setSelectedEntity]
  );

  useEffect(() => {
    syncFromUrl();
  }, [syncFromUrl]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsNarrowViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const urlView = searchParams.get("view") ?? "graph";
  const urlLocation = searchParams.get("location");
  const mapSheetLocation =
    urlView === "map" && urlLocation
      ? ISLAMIC_LOCATIONS.find((l) => l.id === urlLocation) ?? null
      : null;

  /** Mobile: open sheet to browse the full location list without tapping the map first. */
  const [mobileMapBrowseOpen, setMobileMapBrowseOpen] = useState(false);

  const mobileEntitySheetOpen =
    Boolean(selectedEntity) ||
    Boolean(mapSheetLocation) ||
    (view === "map" && mobileMapBrowseOpen);

  /** Map tab: always show the list + details column on lg+; other tabs unchanged. */
  const showDesktopEntityColumn =
    Boolean(selectedEntity) || Boolean(mapSheetLocation) || view === "map";

  const handleMobileEntitySheetOpenChange = useCallback(
    (open: boolean) => {
      if (open) return;
      setMobileMapBrowseOpen(false);
      if (selectedEntity) {
        setSelectedEntity(null);
        return;
      }
      if (urlView === "map" && urlLocation) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("location");
        params.delete("entity");
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
    },
    [pathname, router, searchParams, selectedEntity, setSelectedEntity, urlLocation, urlView]
  );

  useEffect(() => {
    if (view !== "graph") setGraphControlsOpen(false);
  }, [view]);

  useEffect(() => {
    if (view !== "map") setMobileMapBrowseOpen(false);
  }, [view]);

  useEffect(() => {
    if (view !== "graph") return;
    let cancelled = false;
    fetch("/api/graph?full=1")
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const nodes = d.nodes ?? [];
        const links = d.links ?? [];
        const counts: Record<string, number> = {};
        for (const n of nodes) {
          counts[n.type] = (counts[n.type] ?? 0) + 1;
        }
        setGraphStats({ nodeCount: nodes.length, edgeCount: links.length, counts });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [view]);

  return (
    <div className="flex min-h-0 flex-1 flex-col max-lg:min-h-min max-lg:overflow-visible lg:h-full lg:overflow-hidden">
      <Tabs
        value={view}
        onValueChange={(v) => setView(v as typeof view)}
        className="flex min-h-0 min-w-0 flex-1 flex-col max-lg:min-h-min max-lg:overflow-visible lg:h-full lg:overflow-hidden"
      >
        {/* Sticky-style header: title, search, tab triggers */}
        <div className="shrink-0 border-b bg-background/95 px-3 py-2 backdrop-blur sm:px-4 sm:py-3 dark:border-white/10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0 max-w-xl">
              <h1 className="text-balance text-base font-bold sm:text-lg">Explore Islamic Knowledge</h1>
              <p className="mt-0.5 text-pretty text-xs text-muted-foreground sm:text-sm">
                Graph, Timeline, Map, Stories & Topics — all in one place
              </p>
            </div>
            <ExploreSearch className="w-full min-w-0 sm:w-80" />
          </div>
          {/*
            Below lg: 3×2 compact grid — all 6 tabs always visible (no horizontal scroll quirks on mobile Safari).
            lg+: single horizontal row with wrap + center. Shorter than old 2×3 grid (2 rows vs 3).
          */}
          <div className="mt-3 w-full min-w-0">
            <TabsList
              className={cn(
                "h-auto w-full gap-1 rounded-lg bg-muted/50 p-1 text-muted-foreground",
                "grid grid-cols-3",
                "lg:inline-flex lg:min-h-9 lg:w-full lg:flex-wrap lg:justify-center lg:gap-1"
              )}
            >
              {VIEWS.map((v) => {
                const Icon = v.icon;
                return (
                  <TabsTrigger
                    key={v.id}
                    value={v.id}
                    className={cn(
                      "flex min-h-8 w-full items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] leading-tight sm:min-h-9 sm:gap-1.5 sm:px-2 sm:text-xs",
                      "lg:min-h-9 lg:w-auto lg:shrink-0 lg:px-3 lg:text-sm"
                    )}
                  >
                    <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden />
                    {v.label}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>
        </div>

        {/* Row: lg = fixed viewport height + inner scroll; &lt;lg = natural height + PageTransition scroll */}
        <div className="flex min-h-0 flex-1 flex-row items-stretch gap-3 px-2 pb-3 pt-2 max-lg:min-h-min max-lg:overflow-visible sm:gap-4 sm:px-4 sm:pb-4 sm:pt-3 lg:h-full lg:overflow-hidden">
          <ExploreSidebar graphRef={graphControlRef} graphStats={graphStats} />

          <main className="flex min-h-0 min-w-0 flex-1 flex-col max-lg:min-h-min max-lg:overflow-visible overscroll-y-contain scroll-smooth [-webkit-overflow-scrolling:touch] touch-pan-y lg:overflow-y-auto">
            <motion.div
              key={view}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-0 flex-1 flex-col pb-1 max-lg:min-h-min max-lg:h-auto lg:h-full"
            >
              <TabsContent
                value="graph"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreGraphView
                  embedded
                  onEntitySelect={handleGraphEntitySelect}
                  externalVisibleTypes={visibleTypes}
                  externalOnToggleVisibleType={toggleVisibleType}
                  externalTypeFilter={typeFilter}
                  externalOnTypeFilterChange={setTypeFilter}
                  graphControlRef={graphControlRef}
                />
              </TabsContent>
              <TabsContent
                value="timeline"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreTimelineView />
              </TabsContent>
              <TabsContent
                value="map"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreMapView
                  externalFocusEntityId={selectedEntity?.id ?? null}
                  embeddedInExplore
                  onBrowseLocationsPanel={() => setMobileMapBrowseOpen(true)}
                />
              </TabsContent>
              <TabsContent
                value="stories"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreStoriesView />
              </TabsContent>
              <TabsContent
                value="topics"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreTopicsView />
              </TabsContent>
              <TabsContent
                value="relations"
                className="mt-0 flex min-h-0 max-lg:flex-none flex-1 flex-col max-lg:h-auto data-[state=inactive]:hidden lg:min-h-0"
              >
                <ExploreRelationsView />
              </TabsContent>
            </motion.div>
          </main>

          {showDesktopEntityColumn && (
            <aside className="hidden h-full min-h-0 max-h-full w-[min(100%,20rem)] shrink-0 overflow-hidden animate-in fade-in-0 slide-in-from-right-2 duration-200 lg:flex lg:w-80 lg:max-w-[22rem] lg:flex-col xl:w-[22rem]">
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] [scrollbar-gutter:stable] pr-1">
                <ExploreEntityPanel variant="sidebar" />
              </div>
            </aside>
          )}
        </div>

        {isNarrowViewport && (
          <Sheet open={mobileEntitySheetOpen} onOpenChange={handleMobileEntitySheetOpenChange}>
            <SheetContent
              side="bottom"
              aria-describedby={undefined}
              className={cn(
                "flex h-[min(92dvh,calc(100dvh-0.5rem))] max-h-[min(92dvh,calc(100dvh-0.5rem))] flex-col gap-0 overflow-hidden rounded-t-2xl border-0 p-0",
                "pb-[env(safe-area-inset-bottom,0px)]",
                "[&>button.absolute]:hidden"
              )}
            >
              <SheetTitle className="sr-only">Entity and location details</SheetTitle>
              <div className="flex shrink-0 flex-col items-center border-b border-border/60 bg-muted/30 px-4 pb-2 pt-3 dark:border-white/10">
                <div
                  className="mb-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/25"
                  aria-hidden
                />
              </div>
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <ExploreEntityPanel variant="sheet" />
              </div>
            </SheetContent>
          </Sheet>
        )}

        {view === "graph" && (
          <>
            <Sheet open={graphControlsOpen} onOpenChange={setGraphControlsOpen}>
              <SheetContent
                side="left"
                className="flex w-[min(100vw,20rem)] flex-col gap-0 overflow-y-auto p-0 sm:max-w-sm"
              >
                <SheetHeader className="border-b px-4 py-3 text-left">
                  <SheetTitle>Graph controls</SheetTitle>
                </SheetHeader>
                <div
                  className="flex flex-col gap-3 px-4 py-4"
                  role="region"
                  aria-label="Graph filters and statistics"
                >
                  <GraphExploreControls graphRef={graphControlRef} stats={graphStats} />
                </div>
              </SheetContent>
            </Sheet>
            <div className="pointer-events-none fixed bottom-[4.5rem] right-4 z-40 lg:hidden">
              <Button
                type="button"
                size="lg"
                className="pointer-events-auto h-12 w-12 rounded-full shadow-md"
                variant="secondary"
                onClick={() => setGraphControlsOpen(true)}
                aria-label="Open graph filters and legend"
              >
                <SlidersHorizontal className="h-5 w-5" aria-hidden />
              </Button>
            </div>
          </>
        )}
      </Tabs>
    </div>
  );
}
