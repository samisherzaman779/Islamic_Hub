/**
 * Human-readable labels for graph relation keys (edges.json / augmentGraph).
 * Keys not listed fall back to snake_case → words.
 */
export const RELATION_DISPLAY_LABELS: Record<string, string> = {
  mentioned_in: "mentioned in",
  participated_in: "participated in",
  fought_in: "fought in",
  preserves_tradition_of: "preserves tradition of",
  narrated_by: "narrated by",
  family_of: "family of",
  student_of: "student of",
  teacher_of: "teacher of",
  child_of: "child of",
  parent_of: "parent of",
  spouse_of: "spouse of",
};

export function formatRelationLabel(relation: string): string {
  return RELATION_DISPLAY_LABELS[relation] ?? relation.replace(/_/g, " ");
}

/** Frequency-sort unique relation strings (descending by count). */
export function relationTypesByFrequency(
  links: Array<{ relation: string }>
): { relation: string; count: number }[] {
  const m = new Map<string, number>();
  for (const l of links) {
    m.set(l.relation, (m.get(l.relation) ?? 0) + 1);
  }
  return [...m.entries()]
    .map(([relation, count]) => ({ relation, count }))
    .sort((a, b) => b.count - a.count || a.relation.localeCompare(b.relation));
}
