/**
 * Sort timeline rows by a best-effort numeric key parsed from the `year` label
 * (e.g. "610 CE", "c. 622", "256 AH", "570–632 CE" uses first number).
 */

/** Shared row shape for prophets, scholars, and Ahl al-Bayt timelines */
export interface TimelineEventRow {
  id?: string;
  year: string;
  event: string;
}

export interface ProphetMilestone {
  year: string;
  label: string;
  id?: string;
}

export function prophetMilestonesToTimelineEvents(m: ProphetMilestone[]): TimelineEventRow[] {
  const rows: TimelineEventRow[] = m.map((x) => ({
    id: x.id,
    year: x.year,
    event: x.label,
  }));
  return sortTimelineEvents(rows);
}

export interface TimelineSortable {
  year: string;
}

/** First integer or float in the string; ignores commas. Returns null if none. */
export function extractYearSortKey(year: string): number | null {
  const trimmed = year.trim();
  if (!trimmed) return null;
  const m = trimmed.match(/-?\d[\d,]*/);
  if (!m) return null;
  const n = parseFloat(m[0].replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function sortTimelineEvents<T extends TimelineSortable>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const ka = extractYearSortKey(a.year);
    const kb = extractYearSortKey(b.year);
    if (ka != null && kb != null && ka !== kb) return ka - kb;
    if (ka != null && kb == null) return -1;
    if (ka == null && kb != null) return 1;
    return 0;
  });
}
