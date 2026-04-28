import { quranSurahDeepHref } from "@/lib/references/quran-links";

/**
 * Islamic historical locations with coordinates for map view
 * Coordinates: lat, lng (WGS84)
 * mapLat/mapLng: optional pin position when logical coords overlap another marker (e.g. Khandaq vs Medina)
 */
export interface IslamicLocation {
  id: string;
  name: string;
  arabic?: string;
  type: "battle" | "location" | "migration";
  lat: number;
  lng: number;
  /** Pin position on map (defaults to lat/lng) */
  mapLat?: number;
  mapLng?: number;
  year?: number;
  description?: string;
  /** Knowledge-graph node ids that refer to this place */
  graphEntityIds?: string[];
  /** Quran / in-app links shown in Explore “Location Details” */
  references?: Array<{ label: string; href: string }>;
}

export const ISLAMIC_LOCATIONS: IslamicLocation[] = [
  {
    id: "mecca",
    name: "Mecca",
    arabic: "مكة",
    type: "location",
    lat: 21.4225,
    lng: 39.8262,
    description:
      "The sacred city of Makkah: home of the Kaaba, qiblah for prayer, and birthplace of Prophet Muhammad. Hajj and Umrah centre here; the early Muslim community began its mission from this region before the Hijrah to Medina.",
    graphEntityIds: ["location-makkah", "battle-conquest-of-mecca", "battle-siege-of-mecca"],
    references: [
      { label: "Surah al-Baqarah — Hajj & Sacred House", href: "/quran/surah/2" },
      { label: "Entity: Makkah (graph)", href: "/entity/location-makkah" },
    ],
  },
  {
    id: "medina",
    name: "Medina",
    arabic: "المدينة",
    type: "location",
    lat: 24.5247,
    lng: 39.5692,
    description:
      "Al-Madinah al-Munawwarah: the Prophet migrated here (Hijrah, 622 CE) and established the first Muslim polity. His grave is in the Prophet's Mosque; it is second only to Makkah in sanctity for Muslims.",
    graphEntityIds: ["location-madinah"],
    references: [
      { label: "Surah al-Hashr — Medina & migrants", href: quranSurahDeepHref(59, 1) },
      { label: "Entity: Madinah (graph)", href: "/entity/location-madinah" },
    ],
  },
  {
    id: "cave-hira",
    name: "Cave Hira",
    arabic: "غار حراء",
    type: "location",
    lat: 21.4583,
    lng: 39.8667,
    year: 610,
    description:
      "The cave of Hira on Jabal al-Nur, near Mecca, where the first revelation came to Prophet Muhammad, beginning with the opening verses of Surah al-Alaq (96). Muslims traditionally place this in Ramadan, 610 CE — the start of prophethood. (Not to be confused with **Al-Hirah** in Iraq or the later **Battle of Hira** (633 CE) during the Muslim conquest of Persia — that is a different place and event.)",
    graphEntityIds: ["location-cave-hira"],
    references: [
      { label: "Surah al-Alaq (96) — first revelation", href: quranSurahDeepHref(96, 1) },
      { label: "Surah an-Najm (53) — visit to Hira mentioned", href: quranSurahDeepHref(53, 1) },
    ],
  },
  {
    id: "badr",
    name: "Badr",
    arabic: "بدر",
    type: "battle",
    lat: 23.7833,
    lng: 38.7833,
    year: 624,
    description:
      "The first major battle between the Muslims and Quraysh (Ramadan, 2 AH / 624 CE), southwest of Medina. A smaller Muslim force prevailed; the battle is named in the Qur'an and became a turning point for the early community.",
    graphEntityIds: ["battle-badr"],
    references: [
      { label: "Surah al-Anfal — context of Badr", href: quranSurahDeepHref(8, 1) },
      { label: "Entity: Battle of Badr (graph)", href: "/entity/battle-badr" },
    ],
  },
  {
    id: "uhud",
    name: "Uhud",
    arabic: "أحد",
    type: "battle",
    lat: 24.5167,
    lng: 39.6167,
    year: 625,
    description:
      "Fought in 3 AH (625 CE) at Mount Uhud north of Medina. Muslims faced setbacks after archers left their posts; lessons on patience and obedience are drawn from this battle in tradition and commentary.",
    graphEntityIds: ["battle-uhud"],
    references: [
      { label: "Surah Ali Imran — Uhud lessons", href: quranSurahDeepHref(3, 1) },
      { label: "Entity: Uhud (graph)", href: "/entity/battle-uhud" },
    ],
  },
  {
    id: "trench",
    name: "Battle of the Trench",
    arabic: "غزوة الخندق",
    type: "battle",
    lat: 24.5247,
    lng: 39.5692,
    mapLat: 24.5155,
    mapLng: 39.598,
    year: 627,
    description:
      "The Confederates (ahzab) besieged Medina in 5 AH (627 CE). The Muslims dug a trench (khandaq) on Salman al-Farisi's advice, breaking the siege — hence 'Battle of the Trench' or Ghazwat al-Khandaq.",
    graphEntityIds: ["battle-khandaq"],
    references: [
      { label: "Surah al-Ahzab — Confederates (Khandaq)", href: quranSurahDeepHref(33, 1) },
      { label: "Entity: Khandaq (graph)", href: "/entity/battle-khandaq" },
    ],
  },
  {
    id: "karbala",
    name: "Karbala",
    arabic: "كربلاء",
    type: "battle",
    lat: 32.6167,
    lng: 44.0333,
    year: 680,
    description:
      "In 680 CE (61 AH), the Battle of Karbala took place on the plain near the Euphrates: Imam Husayn ibn Ali, family members, and companions faced the Umayyad army and were martyred. The event is commemorated globally; Karbala remains a major city in present-day Iraq.",
    graphEntityIds: ["battle-karbala"],
    references: [
      { label: "Explore entity: Battle of Karbala (graph)", href: "/entity/battle-karbala" },
      { label: "Islamic history timeline", href: "/explore?view=timeline" },
      {
        label: "Al-Islam — martyrs at Karbala (Ziyarah al-Nahiyyah list)",
        href: "https://al-islam.org/sorrow-and-sufferings-noorali-s-merchant/names-martyrs-who-sacrificed-their-lives-karbala-sake-lofty",
      },
    ],
  },
  {
    id: "taif",
    name: "Taif",
    arabic: "الطائف",
    type: "location",
    lat: 21.2703,
    lng: 40.4158,
    description:
      "A fertile highland town east of Mecca. Prophet Muhammad visited Taif to call its people to Islam. The valley of Hunayn, where the Battle of Hunayn was fought in 630 CE, lies in this region — linked in the graph to the Hunayn campaign.",
    graphEntityIds: ["battle-hunayn"],
    references: [
      { label: "Surah at-Tawbah — Hunayn campaign", href: quranSurahDeepHref(9, 1) },
      { label: "Entity: Hunayn (graph)", href: "/entity/battle-hunayn" },
    ],
  },
  {
    id: "hudaybiyyah",
    name: "Hudaybiyyah",
    arabic: "الحديبية",
    type: "location",
    lat: 21.4167,
    lng: 39.8333,
    year: 628,
    description:
      "In 628 CE (6 AH), the Muslims encamped at al-Hudaybiyyah on the way to perform Umrah. Here the Treaty of Hudaybiyyah was agreed with the Quraysh of Mecca: a ten-year truce, return conditions for those who left either side, and deferred pilgrimage until the following year. The Qur'an refers to this as a clear victory (Surah al-Fath, 48). It paved the way for the later opening of Mecca.",
    graphEntityIds: ["treaty-hudaybiyyah"],
    references: [
      { label: "Surah al-Fath (48) — Victory / Hudaybiyyah context", href: quranSurahDeepHref(48, 1) },
      { label: "Explore entity: Treaty of Hudaybiyyah (graph)", href: "/entity/treaty-hudaybiyyah" },
    ],
  },
];

/** Display coordinates for map markers (avoids overlapping pins). */
export function getMapCoordinates(loc: IslamicLocation): [number, number] {
  return [loc.mapLat ?? loc.lat, loc.mapLng ?? loc.lng];
}
