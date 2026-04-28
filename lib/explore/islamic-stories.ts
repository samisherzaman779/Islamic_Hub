/**
 * Explore → Stories: step-by-step narratives aligned with
 * [`ISLAMIC_HISTORY_TIMELINE`](../references/islamic-history-timeline.ts) and map pins
 * [`ISLAMIC_LOCATIONS`](../data/islamic-locations.ts).
 */

import { ISLAMIC_LOCATIONS } from "@/lib/data/islamic-locations";
import { quranSurahDeepHref } from "@/lib/references/quran-links";
import { PROPHET_MUHAMMAD_EN } from "@/lib/islamic/salawat";

export interface StoryParticipant {
  label: string;
  /** When set, badge links to `/entity/[id]`. */
  graphEntityId?: string;
}

export interface IslamicStoryStep {
  text: string;
  participants?: StoryParticipant[];
  /** Gregorian year for this step (optional if same as story header). */
  yearCe?: number;
  quranLink?: { label: string; href: string };
}

export interface IslamicStory {
  /** URL `?story=` value (kebab-case, stable). */
  id: string;
  title: string;
  /** Primary CE year for the narrative. */
  yearCe: number;
  /** Optional Hijri display, e.g. "1 AH". */
  yearAh?: string;
  summary: string;
  /** Row id in `ISLAMIC_HISTORY_TIMELINE` for maintainers. */
  timelineEventId?: string;
  steps: IslamicStoryStep[];
  /**
   * Passed as `entity=` on Explore graph deep links.
   * May be a legacy slug resolved by `resolveCanonicalGraphEntityId`.
   */
  graphExploreSlug: string;
  /**
   * `ISLAMIC_LOCATIONS` entry id for map deep link; omit if no pin.
   */
  mapLocationId?: string;
}

export const ISLAMIC_STORIES: IslamicStory[] = [
  {
    id: "first-revelation",
    title: "The First Revelation",
    yearCe: 610,
    yearAh: "Ramadan / late 1 BH",
    summary: "The Qur’an begins to be revealed to the Prophet ﷺ at Cave Hira.",
    timelineEventId: "first-revelation",
    graphExploreSlug: "first-revelation",
    mapLocationId: "cave-hira",
    steps: [
      {
        text: "The Prophet ﷺ retreats to Cave Hira for devotion.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Cave Hira", graphEntityId: "location-cave-hira" },
        ],
        yearCe: 610,
      },
      {
        text: "Angel Jibril (Gabriel) appears with the first revelation.",
        participants: [{ label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" }],
        yearCe: 610,
      },
      {
        text: "The opening verses of Surah al-‘Alaq are revealed.",
        participants: [{ label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" }],
        quranLink: {
          label: "Surah al-‘Alaq (96) — open in Quran",
          href: quranSurahDeepHref(96, 1),
        },
        yearCe: 610,
      },
    ],
  },
  {
    id: "hijrah",
    title: "The Hijrah (Migration)",
    yearCe: 622,
    yearAh: "1 AH",
    summary: "The Muslim community relocates from Mecca to Medina — a turning point for the ummah.",
    timelineEventId: "hijrah",
    graphExploreSlug: "hijrah",
    mapLocationId: "medina",
    steps: [
      {
        text: "Persecution intensifies in Mecca; Muslims seek safety.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Makkah", graphEntityId: "location-makkah" },
        ],
        yearCe: 622,
      },
      {
        text: "The Prophet ﷺ and Abu Bakr travel toward Yathrib (Medina).",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Abu Bakr", graphEntityId: "abu-bakr" },
        ],
        yearCe: 622,
      },
      {
        text: "The first Islamic polity takes root with Ansar and Muhajirun in Medina.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Medina", graphEntityId: "location-madinah" },
        ],
        yearCe: 622,
      },
    ],
  },
  {
    id: "badr",
    title: "Battle of Badr",
    yearCe: 624,
    yearAh: "2 AH",
    summary: "The first major encounter between the Muslims and Quraysh at Badr.",
    timelineEventId: "battle-of-badr",
    graphExploreSlug: "battle-of-badr",
    mapLocationId: "badr",
    steps: [
      {
        text: "A Quraysh caravan draws military response; forces move toward Badr.",
        participants: [{ label: "Quraysh leaders", graphEntityId: "abu-sufyan-ibn-harb" }],
        yearCe: 624,
      },
      {
        text: "Muslims take position near Badr, outnumbered but united.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Companions", graphEntityId: "abu-bakr" },
        ],
        yearCe: 624,
      },
      {
        text: "The Muslims prevail; the battle is remembered in the Qur’an and seerah.",
        participants: [{ label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" }],
        quranLink: { label: "Surah al-Anfal (8) — context", href: quranSurahDeepHref(8, 1) },
        yearCe: 624,
      },
    ],
  },
  {
    id: "uhud",
    title: "Battle of Uhud",
    yearCe: 625,
    yearAh: "3 AH",
    summary: "A major battle near Mount Uhud north of Medina — victory turns to trial when archers leave their posts.",
    timelineEventId: "battle-of-uhud",
    graphExploreSlug: "battle-of-uhud",
    mapLocationId: "uhud",
    steps: [
      {
        text: "Quraysh return to avenge Badr; armies meet at Uhud.",
        yearCe: 625,
      },
      {
        text: "Muslims gain early advantage on the slopes of Uhud.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Hamza ibn Abdul-Muttalib", graphEntityId: "hamza-ibn-abdul-muttalib" },
        ],
        yearCe: 625,
      },
      {
        text: "Archers leave the ridge; the tide shifts — lessons in discipline and trust in God.",
        quranLink: { label: "Surah Ali ‘Imran (3) — reflection", href: quranSurahDeepHref(3, 1) },
        yearCe: 625,
      },
    ],
  },
  {
    id: "khandaq",
    title: "Battle of the Trench (Khandaq)",
    yearCe: 627,
    yearAh: "5 AH",
    summary: "A confederate coalition besieges Medina; a trench breaks the siege.",
    timelineEventId: "battle-of-the-trench",
    graphExploreSlug: "battle-of-the-trench",
    mapLocationId: "trench",
    steps: [
      {
        text: "Allied tribes and Quraysh gather a large force against Medina.",
        yearCe: 627,
      },
      {
        text: "Salman al-Farsi advises digging a defensive trench (khandaq).",
        participants: [
          { label: "Salman al-Farsi", graphEntityId: "salman-al-farsi" },
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
        ],
        yearCe: 627,
      },
      {
        text: "The siege lifts; Surah al-Ahzab addresses the Confederates.",
        quranLink: { label: "Surah al-Ahzab (33)", href: quranSurahDeepHref(33, 1) },
        yearCe: 627,
      },
    ],
  },
  {
    id: "hudaybiyyah",
    title: "Treaty of Hudaybiyyah",
    yearCe: 628,
    yearAh: "6 AH",
    summary: "A truce at al-Hudaybiyyah shapes relations with Mecca and opens the path to later peace.",
    graphExploreSlug: "treaty-hudaybiyyah",
    mapLocationId: "hudaybiyyah",
    steps: [
      {
        text: "Muslims travel toward Mecca for ‘Umrah and halt at Hudaybiyyah.",
        participants: [{ label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" }],
        yearCe: 628,
      },
      {
        text: "Negotiations produce a ten-year truce and terms for return and pilgrimage.",
        yearCe: 628,
      },
      {
        text: "The Qur’an calls the arrangement a manifest victory (Surah al-Fath).",
        quranLink: { label: "Surah al-Fath (48)", href: quranSurahDeepHref(48, 1) },
        yearCe: 628,
      },
    ],
  },
  {
    id: "conquest-mecca",
    title: "Conquest of Mecca",
    yearCe: 630,
    yearAh: "8 AH",
    summary: "Mecca opens largely without bloodshed; idols are removed from the Kaaba.",
    timelineEventId: "conquest-mecca",
    graphExploreSlug: "conquest-mecca",
    mapLocationId: "mecca",
    steps: [
      {
        text: "The Treaty of Hudaybiyyah is breached; the Prophet ﷺ mobilizes toward Mecca.",
        yearCe: 630,
      },
      {
        text: "A large Muslim force enters Mecca; most opposition yields.",
        participants: [
          { label: PROPHET_MUHAMMAD_EN, graphEntityId: "prophet-muhammad" },
          { label: "Makkah", graphEntityId: "location-makkah" },
        ],
        yearCe: 630,
      },
      {
        text: "The Kaaba is cleansed of idols; general amnesty is proclaimed for many.",
        quranLink: { label: "Surah at-Tawbah (9) — context", href: quranSurahDeepHref(9, 1) },
        yearCe: 630,
      },
    ],
  },
];

/** Build `/explore` map URL with `location` and optional `entity` from graph ids on the pin. */
export function buildExploreMapHref(mapLocationId: string): string {
  const loc = ISLAMIC_LOCATIONS.find((l) => l.id === mapLocationId);
  if (!loc) return "/explore?view=map";
  const params = new URLSearchParams();
  params.set("view", "map");
  params.set("location", loc.id);
  const primary = loc.graphEntityIds?.[0];
  if (primary) params.set("entity", primary);
  return `/explore?${params.toString()}`;
}

export function buildExploreGraphHref(graphExploreSlug: string): string {
  const params = new URLSearchParams();
  params.set("view", "graph");
  params.set("entity", graphExploreSlug);
  return `/explore?${params.toString()}`;
}

export function buildExploreTimelineHref(): string {
  return "/explore?view=timeline";
}

export function getStoryById(id: string): IslamicStory | undefined {
  return ISLAMIC_STORIES.find((s) => s.id === id);
}
