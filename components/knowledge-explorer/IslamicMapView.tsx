"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ISLAMIC_LOCATIONS, type IslamicLocation } from "@/lib/data/islamic-locations";
import { getLocationByGraphEntityId } from "@/lib/map/graph-entity-to-location";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import type { IslamicMapLeafletProps } from "./IslamicMapLeaflet";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";
import { cn } from "@/lib/utils";

const IslamicMapLeaflet = dynamic<IslamicMapLeafletProps>(
  () => import("./IslamicMapLeaflet").then((m) => m.IslamicMapLeaflet),
  {
    ssr: false,
    loading: () => <div className="min-h-[min(360px,55dvh)] w-full flex-1 rounded-xl bg-muted/30 sm:min-h-[400px]" />,
  }
);

function LocationDetail({
  loc,
  className,
}: {
  loc: IslamicLocation;
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="font-semibold mb-1">{loc.name}</h3>
      {loc.arabic && (
        <p dir="rtl" lang="ar" className="font-arabic text-sm text-muted-foreground mb-2">
          {honorProphetMuhammadFull(loc.arabic)}
        </p>
      )}
      <Badge variant={loc.type === "battle" ? "default" : "outline"} className="mb-2">
        {loc.type}
      </Badge>
      {loc.description && (
        <p className="text-sm text-muted-foreground leading-relaxed">
          {honorProphetMuhammadFull(loc.description)}
        </p>
      )}
      {loc.year != null && (
        <p className="text-xs text-muted-foreground mt-2">Year: {loc.year}</p>
      )}
    </div>
  );
}

export interface IslamicMapViewProps {
  /** When the parent already knows the focused graph entity (e.g. Explore). URL `location` / `entity` take priority. */
  externalFocusEntityId?: string | null;
  /** Explore page shows details in the right `ExploreEntityPanel` from `lg` — hide duplicate card in this column. */
  embeddedInExplore?: boolean;
  /** Mobile Explore: open the bottom sheet with the full location list. */
  onBrowseLocationsPanel?: () => void;
}

export function IslamicMapView(props: IslamicMapViewProps = {}) {
  const { externalFocusEntityId, embeddedInExplore = false, onBrowseLocationsPanel } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLg, setIsLg] = useState(true);
  /** After mobile sheet dismiss: ignore `entity` for map focus until `entity` URL changes or user selects a pin. */
  const suppressEntityMapFocus = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const fn = () => setIsLg(mq.matches);
    fn();
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const entityFromUrl = searchParams.get("entity");

  const syncFromUrl = useCallback(() => {
    const locParam = searchParams.get("location");
    const entityParam = searchParams.get("entity");

    if (locParam && ISLAMIC_LOCATIONS.some((l) => l.id === locParam)) {
      suppressEntityMapFocus.current = false;
      setSelectedId(locParam);
      return;
    }
    if (suppressEntityMapFocus.current) {
      setSelectedId(null);
      return;
    }
    if (entityParam) {
      const loc = getLocationByGraphEntityId(resolveCanonicalGraphEntityId(entityParam));
      if (loc) {
        setSelectedId(loc.id);
        return;
      }
    }
    if (externalFocusEntityId) {
      const loc = getLocationByGraphEntityId(resolveCanonicalGraphEntityId(externalFocusEntityId));
      if (loc) {
        setSelectedId(loc.id);
        return;
      }
    }
    setSelectedId(null);
  }, [searchParams, externalFocusEntityId]);

  useEffect(() => {
    syncFromUrl();
  }, [syncFromUrl]);

  /** New graph selection clears "dismissed" state so map can follow `entity` again. */
  useEffect(() => {
    suppressEntityMapFocus.current = false;
  }, [entityFromUrl]);

  const selected = useMemo(
    () => (selectedId ? ISLAMIC_LOCATIONS.find((l) => l.id === selectedId) ?? null : null),
    [selectedId]
  );

  const applySelection = useCallback(
    (loc: IslamicLocation) => {
      suppressEntityMapFocus.current = false;
      setSelectedId(loc.id);
      const params = new URLSearchParams(searchParams.toString());
      params.set("location", loc.id);
      const primary = loc.graphEntityIds?.[0];
      if (primary) {
        params.set("entity", primary);
      } else {
        /** No graph node for this pin — clear stale `entity` or ExploreEntityPanel shows wrong graph row */
        params.delete("entity");
      }
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  /** Explore page uses `ExploreEntityPanel` bottom sheet — avoid stacking a second sheet on mobile. */
  const sheetOpen = Boolean(selected) && !isLg && !embeddedInExplore;

  return (
    <div
      className={cn(
        "flex gap-4 p-4",
        embeddedInExplore
          ? "w-full min-h-0 max-lg:flex-none flex-1 flex-col max-lg:min-h-min sm:flex-row sm:items-stretch"
          : "h-full min-h-0 flex-1 overflow-hidden"
      )}
    >
      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border bg-muted/20 relative">
        {embeddedInExplore && !isLg && onBrowseLocationsPanel && (
          <div className="pointer-events-none absolute right-2 top-2 z-[25] sm:right-3 sm:top-3">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="pointer-events-auto shadow-md"
              onClick={onBrowseLocationsPanel}
            >
              All locations
            </Button>
          </div>
        )}
        <IslamicMapLeaflet
          locations={ISLAMIC_LOCATIONS}
          selectedId={selectedId}
          onSelect={applySelection}
          className="z-0 min-h-[min(360px,55dvh)] w-full flex-1 rounded-xl sm:min-h-[400px]"
        />
        {/* Horizontal strip: solid panel + visible scrollbar so all locations are reachable */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-[15] px-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 sm:bottom-6 sm:px-2">
          <div className="pointer-events-auto rounded-xl border border-border bg-background/98 p-2 shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-background dark:shadow-black/30">
            <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
              Locations — scroll sideways
            </p>
            <div
              className={cn(
                "flex max-w-full snap-x snap-mandatory gap-2 overflow-x-auto overflow-y-hidden pb-1",
                /* Thin visible scrollbar (was hidden, so users missed overflow) */
                "[scrollbar-width:thin]",
                "[scrollbar-color:var(--muted-foreground)_var(--muted)]",
                "[&::-webkit-scrollbar]:h-2",
                "[&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-muted/60",
                "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-muted-foreground/45 dark:[&::-webkit-scrollbar-thumb]:bg-muted-foreground/55"
              )}
              role="toolbar"
              aria-label="Jump to location on map. Scroll horizontally to see all locations."
            >
              {ISLAMIC_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => applySelection(loc)}
                  className={cn(
                    "shrink-0 snap-start rounded-lg border px-2.5 py-2 text-left text-xs font-semibold shadow-sm transition-colors sm:px-3",
                    selectedId === loc.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted text-foreground hover:bg-muted/80 dark:border-white/20 dark:bg-secondary dark:text-foreground dark:hover:bg-secondary/90"
                  )}
                >
                  <span className="whitespace-nowrap">
                    {loc.name}
                    {loc.year != null && ` (${loc.year})`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {!embeddedInExplore && (
        <aside className="hidden min-h-0 w-72 shrink-0 flex-col gap-4 overflow-y-auto overflow-x-hidden overscroll-contain lg:flex">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Locations & Battles</h3>
            <div className="space-y-1">
              {ISLAMIC_LOCATIONS.map((loc) => (
                <Card
                  key={loc.id}
                  className={`cursor-pointer transition-colors ${
                    selectedId === loc.id ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/30"
                  }`}
                  onClick={() => applySelection(loc)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{loc.name}</span>
                      <Badge variant={loc.type === "battle" ? "default" : "secondary"} className="text-xs">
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

          {selected && (
            <Card className="border-primary/20 dark:border-primary/30">
              <CardContent className="p-4">
                <LocationDetail loc={selected} />
              </CardContent>
            </Card>
          )}
        </aside>
      )}

      <Sheet
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) {
            suppressEntityMapFocus.current = true;
            setSelectedId(null);
            const params = new URLSearchParams(searchParams.toString());
            params.delete("location");
            router.replace(`${pathname}?${params.toString()}`, { scroll: false });
          }
        }}
      >
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto lg:hidden rounded-t-xl z-[500]">
          {selected && (
            <>
              <SheetHeader className="text-left space-y-1 pr-8">
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription className="text-muted-foreground">
                  {selected.arabic && <span dir="rtl" className="block font-arabic">{selected.arabic}</span>}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4">
                <LocationDetail loc={selected} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
