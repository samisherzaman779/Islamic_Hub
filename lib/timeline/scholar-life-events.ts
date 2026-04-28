import { sortTimelineEvents, type TimelineEventRow } from "./sort-timeline-events";

export interface ScholarMilestone {
  year?: string;
  label: string;
  id?: string;
}

export interface ScholarTimelineInput {
  milestones?: ScholarMilestone[];
  birth_year?: number;
  death_year?: number;
  era?: string;
}

export type { TimelineEventRow };

const MDASH = "\u2014";

/**
 * Builds display rows for scholar life: JSON milestones win; otherwise derive from AH years + era.
 */
export function buildScholarTimeline(profile: ScholarTimelineInput): TimelineEventRow[] {
  if (profile.milestones && profile.milestones.length > 0) {
    const rows: TimelineEventRow[] = profile.milestones.map((m, i) => ({
      id: m.id ?? `milestone-${i}`,
      year: m.year?.trim() || MDASH,
      event: m.label,
    }));
    return sortTimelineEvents(rows);
  }

  const derived: TimelineEventRow[] = [];

  if (profile.birth_year != null) {
    derived.push({
      id: "birth",
      year: `~${profile.birth_year} AH`,
      event: "Born",
    });
  }

  if (profile.era?.trim()) {
    derived.push({
      id: "era",
      year: MDASH,
      event: profile.era.trim(),
    });
  }

  if (profile.death_year != null) {
    derived.push({
      id: "death",
      year: `~${profile.death_year} AH`,
      event: "Died",
    });
  }

  /* Fixed order for derived rows; JSON milestones are sorted by year label above. */
  return derived;
}
