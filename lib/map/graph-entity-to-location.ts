import {
  ISLAMIC_LOCATIONS,
  type IslamicLocation,
} from "@/lib/data/islamic-locations";

/**
 * Graph node ids → map location `id`. Prefer `graphEntityIds` on each
 * [`IslamicLocation`](lib/data/islamic-locations.ts); use this for extras.
 */
/** Optional extras when a graph id is not listed on any `IslamicLocation.graphEntityIds`.
 * Do not use random “nearest” cities — prefer adding a real `IslamicLocation` row.
 */
const GRAPH_ENTITY_ALIASES: Record<string, string> = {};

function buildGraphIndex(): Map<string, string> {
  const m = new Map<string, string>();
  for (const loc of ISLAMIC_LOCATIONS) {
    for (const gid of loc.graphEntityIds ?? []) {
      m.set(gid, loc.id);
    }
  }
  for (const [gid, locId] of Object.entries(GRAPH_ENTITY_ALIASES)) {
    if (!m.has(gid) && ISLAMIC_LOCATIONS.some((l) => l.id === locId)) {
      m.set(gid, locId);
    }
  }
  return m;
}

let cachedIndex: Map<string, string> | null = null;

function graphEntityToLocationId(): Map<string, string> {
  if (!cachedIndex) cachedIndex = buildGraphIndex();
  return cachedIndex;
}

/** Resolve a knowledge-graph entity id to a map location id, if any. */
export function getLocationIdByGraphEntityId(entityId: string): string | undefined {
  if (ISLAMIC_LOCATIONS.some((l) => l.id === entityId)) {
    return entityId;
  }
  return graphEntityToLocationId().get(entityId);
}

export function getLocationByGraphEntityId(entityId: string): IslamicLocation | undefined {
  const id = getLocationIdByGraphEntityId(entityId);
  if (!id) return undefined;
  return ISLAMIC_LOCATIONS.find((l) => l.id === id);
}
