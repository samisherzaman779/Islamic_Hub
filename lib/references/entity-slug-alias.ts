/**
 * Maps URL slugs / legacy ids to canonical knowledge-graph node ids.
 * Keeps old links working after aligning timeline & UI with `nodes.json`.
 */

const SLUG_TO_GRAPH_ID: Record<string, string> = {
  // Islamic History timeline (legacy card ids → graph)
  "battle-of-badr": "battle-badr",
  "battle-of-uhud": "battle-uhud",
  "battle-of-the-trench": "battle-khandaq",
  "conquest-mecca": "battle-conquest-of-mecca",
  // Narrative ids that are not graph nodes but often bookmarked
  "first-revelation": "prophet-muhammad",
  "public-dawah": "location-makkah",
  hijrah: "location-madinah",
  "farewell-pilgrimage": "prophet-muhammad",
  "passing-prophet": "prophet-muhammad",
};

/**
 * Returns canonical graph id for API `/api/graph?node=` and `/entity/[id]` fetch.
 * If unknown, returns the original id.
 */
export function resolveCanonicalGraphEntityId(id: string): string {
  return SLUG_TO_GRAPH_ID[id] ?? id;
}
