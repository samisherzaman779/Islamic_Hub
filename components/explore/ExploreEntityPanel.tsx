"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Link2, FileText, StickyNote, Sparkles } from "lucide-react";
import { useExplore } from "@/contexts/ExploreContext";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import { formatGraphNodeDisplayName, honorProphetMuhammadFull } from "@/lib/islamic/salawat";
import { ISLAMIC_LOCATIONS, type IslamicLocation } from "@/lib/data/islamic-locations";
import { cn } from "@/lib/utils";
import { ensureQuranReaderDeepLink } from "@/lib/references/quran-links";

export type ExploreEntityPanelVariant = "sidebar" | "sheet";

interface ExploreEntityPanelProps {
  /** `sheet`: bottom drawer on small screens — full height + scroll. */
  variant?: ExploreEntityPanelVariant;
}

export function ExploreEntityPanel({ variant = "sidebar" }: ExploreEntityPanelProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = searchParams.get("view");
  const locationId = searchParams.get("location");
  const mapLocation =
    view === "map" && locationId
      ? ISLAMIC_LOCATIONS.find((l) => l.id === locationId) ?? null
      : null;

  const { selectedEntity, setSelectedEntity } = useExplore();
  const [neighbors, setNeighbors] = useState<Array<{ id: string; name: string; type: string; relation: string; href?: string }>>([]);
  const [loading, setLoading] = useState(false);

  const clearMapLocation = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("location");
    params.delete("entity");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (!selectedEntity?.id) {
      setNeighbors([]);
      return;
    }
    setLoading(true);
    const graphId = resolveCanonicalGraphEntityId(selectedEntity.id);
    fetch(`/api/graph?node=${encodeURIComponent(graphId)}&detail=1`)
      .then((r) => r.json())
      .then((d) => setNeighbors(d.neighbors ?? []))
      .finally(() => setLoading(false));
  }, [selectedEntity?.id]);

  const mapLocForEntity = useMemo(() => {
    if (!selectedEntity?.id) return null;
    const gid = resolveCanonicalGraphEntityId(selectedEntity.id);
    return ISLAMIC_LOCATIONS.find((l) => l.graphEntityIds?.includes(gid)) ?? null;
  }, [selectedEntity?.id]);

  const mapPanelScrollRef = useRef<HTMLDivElement>(null);

  /** After picking another place, jump to top so updated details are in view. */
  useEffect(() => {
    if (view !== "map" || selectedEntity) return;
    mapPanelScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [locationId, selectedEntity, view]);

  const goToMapLocation = (loc: IslamicLocation) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("location", loc.id);
    const primary = loc.graphEntityIds?.[0];
    if (primary) {
      params.set("entity", primary);
    } else {
      params.delete("entity");
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  /**
   * Map tab: "Location details" on top when selected; "Locations & Battles" list below.
   */
  if (!selectedEntity && view === "map") {
    const detailBody = mapLocation && (
      <div className="mt-3 space-y-3">
        <div>
          <p className="text-base font-semibold">{mapLocation.name}</p>
          {mapLocation.arabic && (
            <p dir="rtl" lang="ar" className="font-arabic text-sm text-muted-foreground">
              {honorProphetMuhammadFull(mapLocation.arabic)}
            </p>
          )}
        </div>
        <Badge variant={mapLocation.type === "battle" ? "default" : "outline"} className="text-xs capitalize">
          {mapLocation.type}
        </Badge>
        {mapLocation.description && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {honorProphetMuhammadFull(mapLocation.description)}
          </p>
        )}
        {mapLocation.year != null && (
          <p className="text-xs text-muted-foreground">Year: {mapLocation.year}</p>
        )}
        <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3 dark:border-white/10">
          {mapLocation.graphEntityIds?.[0] && (
            <Button variant="default" size="sm" asChild>
              <Link href={`/entity/${encodeURIComponent(mapLocation.graphEntityIds[0])}`}>
                Entity page →
              </Link>
            </Button>
          )}
          {mapLocation.graphEntityIds &&
            mapLocation.graphEntityIds.length > 1 &&
            mapLocation.graphEntityIds.slice(1).map((gid) => (
              <Button key={gid} variant="outline" size="sm" asChild>
                <Link href={`/entity/${encodeURIComponent(gid)}`}>
                  Related: {gid.split("-").pop()} →
                </Link>
              </Button>
            ))}
          <Button variant="secondary" size="sm" asChild>
            <Link href={`/chat?q=${encodeURIComponent(mapLocation.name)}`}>Ask AI</Link>
          </Button>
        </div>
        {mapLocation.references && mapLocation.references.length > 0 && (
          <div className="border-t border-border/60 pt-3 dark:border-white/10">
            <p className="mb-2 text-xs font-medium text-muted-foreground">References</p>
            <ul className="space-y-1.5">
              {mapLocation.references.map((r) => (
                <li key={r.href}>
                  <Link
                    href={ensureQuranReaderDeepLink(r.href)}
                    scroll={false}
                    className="break-words text-xs text-primary hover:underline"
                  >
                    {r.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );

    return (
      <Card
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden border-primary/20 dark:border-primary/30",
          variant === "sheet"
            ? "h-full min-h-0 rounded-none border-x-0 border-b-0 border-t bg-background shadow-none"
            : "h-full min-h-0 rounded-xl"
        )}
      >
        {/* One scroll region: details on top, list below — full sheet scroll on mobile */}
        <div
          ref={mapPanelScrollRef}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y",
            variant === "sheet" ? "px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-1" : "p-3"
          )}
        >
          {mapLocation && (
            <div className="mb-5 border-b border-border/80 bg-muted/25 px-3 py-3 dark:border-white/10 dark:bg-muted/15">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold text-primary">Location details</h4>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={clearMapLocation}
                  aria-label="Clear location selection"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {detailBody}
            </div>
          )}

          <div className={cn("border-b border-border/60 pb-3 dark:border-white/10", mapLocation ? "" : "pt-1")}>
            <h3 className="text-sm font-semibold leading-tight">Locations & Battles</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {mapLocation
                ? "Scroll to see every place — tap a row to switch details at the top."
                : "Choose a place on the map or below — details open at the top when selected."}
            </p>
          </div>

          <div className="space-y-1.5 pt-3">
            {ISLAMIC_LOCATIONS.map((loc) => (
              <Card
                key={loc.id}
                role="button"
                tabIndex={0}
                onClick={() => goToMapLocation(loc)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    goToMapLocation(loc);
                  }
                }}
                className={cn(
                  "cursor-pointer transition-colors",
                  locationId === loc.id
                    ? "border-primary ring-2 ring-primary/25"
                    : "hover:border-primary/35"
                )}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{loc.name}</span>
                    <Badge variant={loc.type === "battle" ? "default" : "secondary"} className="text-xs capitalize">
                      {loc.type}
                    </Badge>
                  </div>
                  {loc.year != null && (
                    <span className="text-xs text-muted-foreground">{loc.year}</span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (!selectedEntity) return null;

  const displayTitle = formatGraphNodeDisplayName({
    id: selectedEntity.id,
    type: selectedEntity.type,
    name: selectedEntity.name,
  });

  const byRelation = neighbors.reduce<Record<string, typeof neighbors>>((acc, n) => {
    const r = n.relation || "related";
    if (!acc[r]) acc[r] = [];
    acc[r].push(n);
    return acc;
  }, {});

  return (
    <Card
      className={cn(
        "flex flex-col min-h-0 flex-1 overflow-hidden border-primary/20 dark:border-primary/30",
        variant === "sheet"
          ? "h-full rounded-none rounded-t-xl border-x-0 border-b-0 border-t bg-background shadow-none"
          : "h-full rounded-xl"
      )}
    >
      <div className="p-3 border-b flex items-center justify-between shrink-0">
        <h3 className="font-semibold text-sm">Entity Details</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSelectedEntity(null)}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      <Tabs key={selectedEntity.id} defaultValue="overview" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-2 mt-2 grid shrink-0 grid-cols-3 gap-1">
          <TabsTrigger value="overview" className="text-xs">
            <FileText className="h-3.5 w-3.5 mr-1" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="relations" className="text-xs">
            <Link2 className="h-3.5 w-3.5 mr-1" />
            Relations
          </TabsTrigger>
          <TabsTrigger value="notes" className="text-xs">
            <StickyNote className="h-3.5 w-3.5 mr-1" />
            Notes
          </TabsTrigger>
        </TabsList>
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y">
          <TabsContent value="overview" className="mt-0 p-3">
            <div className="space-y-3">
              <h4 className="font-semibold">{displayTitle}</h4>
              {selectedEntity.arabic && (
                <p dir="rtl" lang="ar" className="font-arabic text-sm text-muted-foreground">
                  {selectedEntity.id === "prophet-muhammad"
                    ? `${selectedEntity.arabic} ${"\uFDFA"}`
                    : selectedEntity.arabic}
                </p>
              )}
              <p className="text-xs text-muted-foreground capitalize">
                Type: {selectedEntity.type.replace(/_/g, " ")}
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedEntity.href && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={ensureQuranReaderDeepLink(selectedEntity.href)} scroll={false}>
                      View full details →
                    </Link>
                  </Button>
                )}
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/entity/${encodeURIComponent(selectedEntity.id)}`}>
                    Entity page →
                  </Link>
                </Button>
                <Button variant="secondary" size="sm" asChild>
                  <Link
                    href={`/chat?q=${encodeURIComponent(displayTitle)}`}
                  >
                    Ask AI →
                  </Link>
                </Button>
              </div>
              {mapLocForEntity?.description && (
                <div className="pt-2 border-t space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Map overview</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {honorProphetMuhammadFull(mapLocForEntity.description)}
                  </p>
                </div>
              )}
              {mapLocForEntity?.references && mapLocForEntity.references.length > 0 && (
                <div className="pt-2 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">References</p>
                  <ul className="space-y-1.5">
                    {mapLocForEntity.references.map((r) => (
                      <li key={r.href}>
                        <Link
                          href={ensureQuranReaderDeepLink(r.href)}
                          scroll={false}
                          className="text-xs text-primary hover:underline break-words"
                        >
                          {r.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="pt-2 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Insights
                </p>
                <p className="text-xs text-muted-foreground">
                  Ask AI about this entity in the chat for deeper insights.
                </p>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="relations" className="mt-0 p-3">
            {loading ? (
              <p className="text-xs text-muted-foreground">Loading...</p>
            ) : Object.keys(byRelation).length === 0 ? (
              <p className="text-xs text-muted-foreground">No relations found.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(byRelation).map(([rel, items]) => (
                  <div key={rel}>
                    <p className="text-xs font-medium text-muted-foreground capitalize mb-1">
                      {rel.replace(/_/g, " ")}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {items.map((n) =>
                        n.href ? (
                          <Link
                            key={n.id}
                            href={ensureQuranReaderDeepLink(n.href)}
                            scroll={false}
                            className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/80"
                          >
                            {formatGraphNodeDisplayName({
                              id: n.id,
                              type: n.type,
                              name: n.name,
                            })}
                          </Link>
                        ) : (
                          <Link
                            key={n.id}
                            href={`/entity/${encodeURIComponent(n.id)}`}
                            className="text-xs px-2 py-1 rounded-md bg-muted hover:bg-muted/80"
                          >
                            {formatGraphNodeDisplayName({
                              id: n.id,
                              type: n.type,
                              name: n.name,
                            })}
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="notes" className="mt-0 p-3">
            <textarea
              placeholder="Add research notes..."
              className="w-full min-h-[100px] rounded-md border bg-background px-3 py-2 text-sm resize-none"
              rows={4}
            />
            <Button size="sm" className="mt-2">
              Save Note
            </Button>
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  );
}
