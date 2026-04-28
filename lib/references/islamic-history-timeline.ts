/**
 * Islamic History timeline (seerah) — IDs and links must match
 * [`data/knowledge-graph/nodes.json`](data/knowledge-graph/nodes.json) where possible.
 *
 * Old UI used ids like `battle-of-badr` while the graph uses `battle-badr`.
 */

import { PROPHET_MUHAMMAD_EN, SALAWAT } from "@/lib/islamic/salawat";

export type IslamicHistoryEventType = "revelation" | "event" | "battle";

export interface IslamicHistoryEvent {
  id: string;
  year: number;
  title: string;
  desc: string;
  type: IslamicHistoryEventType;
  location?: string;
  participants?: string[];
  /**
   * Canonical knowledge-graph node id (see nodes.json). Used for /entity/[id] and Explore graph.
   * Omit when no dedicated node exists.
   */
  graphEntityId?: string;
  /**
   * Primary in-app link when graph node is missing or Quran is the best source.
   */
  primaryLink?: { label: string; href: string };
}

export const ISLAMIC_HISTORY_TIMELINE: IslamicHistoryEvent[] = [
  {
    id: "first-revelation",
    year: 610,
    title: "First Revelation",
    desc: "Revelation of Quran begins at Cave Hira",
    type: "revelation",
    location: "Cave Hira, Mecca",
    participants: [PROPHET_MUHAMMAD_EN, "Angel Jibril"],
    primaryLink: { label: "Open Quran — Al-‘Alaq (96:1)", href: "/quran/surah/96?ayah=1" },
    graphEntityId: "prophet-muhammad",
  },
  {
    id: "public-dawah",
    year: 613,
    title: "Public Da'wah",
    desc: `The Prophet ${SALAWAT} begins public preaching in Mecca`,
    type: "event",
    location: "Mecca",
    participants: [PROPHET_MUHAMMAD_EN, "Early Muslims"],
    graphEntityId: "location-makkah",
  },
  {
    id: "hijrah",
    year: 622,
    title: "Hijrah",
    desc: "Migration to Medina",
    type: "event",
    location: "Mecca → Medina",
    participants: [PROPHET_MUHAMMAD_EN, "Abu Bakr", "Companions"],
    graphEntityId: "location-madinah",
  },
  {
    id: "battle-of-badr",
    year: 624,
    title: "Battle of Badr",
    desc: "First major battle",
    type: "battle",
    location: "Badr",
    participants: [PROPHET_MUHAMMAD_EN, "Abu Bakr", "Umar", "Ali"],
    graphEntityId: "battle-badr",
  },
  {
    id: "battle-of-uhud",
    year: 625,
    title: "Battle of Uhud",
    desc: "Battle at Mount Uhud",
    type: "battle",
    location: "Uhud, Medina",
    participants: [PROPHET_MUHAMMAD_EN, "Hamza", "Companions"],
    graphEntityId: "battle-uhud",
  },
  {
    id: "battle-of-the-trench",
    year: 627,
    title: "Battle of the Trench",
    desc: "Siege of Medina",
    type: "battle",
    location: "Medina",
    participants: [PROPHET_MUHAMMAD_EN, "Salman al-Farsi", "Companions"],
    graphEntityId: "battle-khandaq",
  },
  {
    id: "conquest-mecca",
    year: 630,
    title: "Conquest of Mecca",
    desc: "Peaceful conquest of Mecca",
    type: "event",
    location: "Mecca",
    participants: [PROPHET_MUHAMMAD_EN, "10,000 Companions"],
    graphEntityId: "battle-conquest-of-mecca",
  },
  {
    id: "farewell-pilgrimage",
    year: 632,
    title: "Farewell Pilgrimage",
    desc: `Last Hajj of the Prophet ${SALAWAT}`,
    type: "event",
    location: "Mecca",
    participants: [PROPHET_MUHAMMAD_EN, "100,000+ Muslims"],
    graphEntityId: "prophet-muhammad",
  },
  {
    id: "passing-prophet",
    year: 632,
    title: "Passing of the Prophet",
    desc: `${PROPHET_MUHAMMAD_EN} passes away`,
    type: "event",
    location: "Medina",
    participants: ["Companions", "Ahl al-Bayt"],
    graphEntityId: "prophet-muhammad",
  },
];

/** Explore / graph URLs must use the canonical graph id, not the display row id. */
export function getGraphEntityIdForTimelineRow(event: IslamicHistoryEvent): string | undefined {
  return event.graphEntityId;
}
