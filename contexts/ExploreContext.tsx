"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import { graphEntityFromIslamicMapLocation } from "@/lib/explore/enrich-entity-from-map-location";

export type ExploreView = "graph" | "timeline" | "map" | "stories" | "topics" | "relations";

export interface GraphEntity {
  id: string;
  type: string;
  name: string;
  arabic?: string;
  href?: string;
}

export interface ExploreState {
  view: ExploreView;
  selectedEntity: GraphEntity | null;
  searchQuery: string;
  typeFilter: string;
  visibleTypes: Set<string>;
}

const DEFAULT_STATE: ExploreState = {
  view: "graph",
  selectedEntity: null,
  searchQuery: "",
  typeFilter: "all",
  visibleTypes: new Set(["prophet", "sahabi", "ahl_al_bayt", "battle", "location", "quran", "hadith", "scholar", "topic"]),
};

/** Types to show when focusing on prophets cluster */
const PROPHETS_CLUSTER_TYPES = new Set(["prophet", "location", "topic", "quran"]);

interface ExploreContextValue extends ExploreState {
  setView: (view: ExploreView) => void;
  setSelectedEntity: (entity: GraphEntity | null) => void;
  setSearchQuery: (q: string) => void;
  setTypeFilter: (filter: string) => void;
  toggleVisibleType: (type: string) => void;
  focusProphetsCluster: () => void;
  syncFromUrl: () => void;
}

const ExploreContext = createContext<ExploreContextValue | null>(null);

export function ExploreProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [view, setViewState] = useState<ExploreView>("graph");
  const [selectedEntity, setSelectedEntityState] = useState<GraphEntity | null>(null);
  const [searchQuery, setSearchQueryState] = useState("");
  const [typeFilter, setTypeFilterState] = useState("all");
  const [visibleTypes, setVisibleTypesState] = useState<Set<string>>(DEFAULT_STATE.visibleTypes);

  const setView = useCallback(
    (v: ExploreView) => {
      setViewState(v);
      const params = new URLSearchParams(searchParams.toString());
      params.set("view", v);
      router.replace(`/explore?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const setSelectedEntity = useCallback(
    (entity: GraphEntity | null) => {
      setSelectedEntityState(entity);
      const currentEntityId = searchParams.get("entity");
      const nextEntityId = entity?.id ?? null;
      /** Avoid router.replace when URL already matches — prevents searchParams churn + infinite effect loops */
      if (currentEntityId === nextEntityId) {
        return;
      }
      const params = new URLSearchParams(searchParams.toString());
      if (entity) params.set("entity", entity.id);
      else params.delete("entity");
      router.replace(`/explore?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const setSearchQuery = useCallback((q: string) => setSearchQueryState(q), []);
  const setTypeFilter = useCallback((f: string) => setTypeFilterState(f), []);
  const toggleVisibleType = useCallback((type: string) => {
    setVisibleTypesState((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }, []);

  const focusProphetsCluster = useCallback(() => {
    setTypeFilterState("prophet");
    setVisibleTypesState(PROPHETS_CLUSTER_TYPES);
  }, []);

  const syncFromUrl = useCallback(() => {
    const v = searchParams.get("view");
    if (v && ["graph", "timeline", "map", "stories", "topics", "relations"].includes(v)) {
      setViewState(v as ExploreView);
    }
    const entityId = searchParams.get("entity");
    if (entityId) {
      const canonicalId = resolveCanonicalGraphEntityId(entityId);
      const fromMap = graphEntityFromIslamicMapLocation(entityId);
      const next: GraphEntity = fromMap ?? {
        id: canonicalId,
        type: "unknown",
        name: canonicalId,
      };
      setSelectedEntityState((prev) => {
        if (
          prev?.id === next.id &&
          prev?.name === next.name &&
          prev?.type === next.type &&
          prev?.arabic === next.arabic
        ) {
          return prev;
        }
        return next;
      });
    } else {
      setSelectedEntityState(null);
    }
    const q = searchParams.get("q");
    if (q != null) setSearchQueryState(q);
  }, [searchParams]);

  const value = useMemo<ExploreContextValue>(
    () => ({
      view,
      selectedEntity,
      searchQuery,
      typeFilter,
      visibleTypes,
      setView,
      setSelectedEntity,
      setSearchQuery,
      setTypeFilter,
      toggleVisibleType,
      focusProphetsCluster,
      syncFromUrl,
    }),
    [
      view,
      selectedEntity,
      searchQuery,
      typeFilter,
      visibleTypes,
      setView,
      setSelectedEntity,
      setSearchQuery,
      setTypeFilter,
      toggleVisibleType,
      focusProphetsCluster,
      syncFromUrl,
    ]
  );

  return <ExploreContext.Provider value={value}>{children}</ExploreContext.Provider>;
}

export function useExplore() {
  const ctx = useContext(ExploreContext);
  if (!ctx) throw new Error("useExplore must be used within ExploreProvider");
  return ctx;
}
