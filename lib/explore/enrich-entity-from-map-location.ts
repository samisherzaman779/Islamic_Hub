import { ISLAMIC_LOCATIONS } from "@/lib/data/islamic-locations";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";

/** When `entity=` matches a map pin’s graph id, use friendly name / Arabic from `ISLAMIC_LOCATIONS`. */
export function graphEntityFromIslamicMapLocation(entityId: string): {
  id: string;
  type: string;
  name: string;
  arabic?: string;
  href?: string;
} | null {
  const canonicalId = resolveCanonicalGraphEntityId(entityId);
  for (const loc of ISLAMIC_LOCATIONS) {
    if (loc.graphEntityIds?.includes(canonicalId)) {
      return {
        id: canonicalId,
        type: loc.type,
        name: loc.name,
        arabic: loc.arabic,
        href: `/entity/${encodeURIComponent(canonicalId)}`,
      };
    }
  }
  return null;
}
