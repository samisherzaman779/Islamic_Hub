/**
 * Rich overview copy for knowledge-graph entity pages (battles, locations, etc.)
 * Graph `nodes.json` often only has { id, type, name } — this fills the Overview tab.
 */
import type { IslamicLocation } from "@/lib/data/islamic-locations";
import { getLocationByGraphEntityId } from "@/lib/map/graph-entity-to-location";

export interface GraphEntityRichOverview {
  summary: string;
  year?: number;
  locationLabel?: string;
  arabic?: string;
  /** Link to Explore map with pin */
  mapExploreHref?: string;
}

/** Long-form summaries keyed by canonical graph node id */
const SUMMARIES: Record<string, string> = {
  "battle-badr":
    "The Battle of Badr (17 Ramadan 2 AH / 13 March 624 CE) was the first major military encounter between the Muslims of Medina and the Quraysh of Mecca. Despite being outnumbered, the Muslims achieved a decisive victory; the event is mentioned in the Quran (e.g. Surah Al-Anfal). It strengthened the Muslim community and is a key moment in early Islamic history.",
  "battle-uhud":
    "The Battle of Uhud (Shawwal 3 AH / March 625 CE) took place near Mount Uhud outside Medina. Though the Muslims initially had the advantage, a tactical setback led to losses, including the martyrdom of Hamza ibn Abdul-Muttalib. The battle taught discipline and obedience and is reflected upon in the Quran and Prophetic tradition.",
  "battle-khandaq":
    "The Battle of the Trench (Khandaq), Shawwal 5 AH / 627 CE, was a defensive siege of Medina. The Muslims dug a trench (per Salman al-Farsi’s suggestion), blunting the allied armies’ cavalry. It ended without a full pitched battle and is a major episode of the Medinan period.",
  "battle-karbala":
    "In 61 AH / 680 CE, Imam Husayn ibn Ali and a small group faced the Umayyad army at Karbala. The martyrdom of Husayn and many companions became a defining moment of sacrifice and justice in Muslim memory; Karbala (Iraq) remains a major centre of visitation and reflection.",
  "location-cave-hira":
    "Cave Hira on Jabal al-Nur is where the first revelation to Prophet Muhammad ﷺ is traditionally placed (Surah al-Alaq, 96), marking the beginning of prophethood in Ramadan, 610 CE.",
  "treaty-hudaybiyyah":
    "At al-Hudaybiyyah (6 AH / 628 CE), Muslims negotiated a truce with Quraysh: a ten-year peace, return rules for converts, and deferred Umrah. Surah al-Fath (48) calls it a manifest victory; it preceded the opening of Mecca.",
  "battle-hunayn":
    "The Battle of Hunayn (8 AH / 630 CE) occurred in the Hunayn valley near Ta’if, shortly after the conquest of Mecca. A large coalition of Hawazin and Thaqif initially caused confusion among some Muslim ranks; the Prophet ﷺ remained firm, and the Muslims prevailed. Spoils and captives were handled per Quranic guidance (Surah At-Tawbah).",
  "battle-conquest-of-mecca":
    "The Conquest (Opening) of Mecca (Ramadan 8 AH / January 630 CE) was largely peaceful. The Prophet ﷺ entered with a large force; most of the city submitted. Idols were removed from the Kaaba, and general amnesty was granted to many former opponents—a turning point unifying Arabia under Islam.",
  "battle-battle-of-the-camel":
    "The Battle of the Camel (36 AH / 656 CE) was fought near Basra between supporters of Ali ibn Abi Talib and those who sought justice for Uthman’s assassination, including Aisha (may Allah be pleased with her). It is a major early fitna (civil strife) episode in Islamic history.",
  "battle-battle-of-siffin":
    "The Battle of Siffin (37 AH / 657 CE) was fought on the Euphrates between the forces of Ali ibn Abi Talib and Muawiyah’s supporters. It ended inconclusively after arbitration was agreed; it shaped later Sunni–Shia historical narratives.",
  "battle-qadisiyyah":
    "The Battle of Qadisiyyah (15 AH / 636 CE) opened the Muslim conquest of Persia. Muslim forces defeated the Sassanid army, leading to the fall of Ctesiphon and the gradual Islamization of Iraq.",
  "battle-conquest-of-syria":
    "Early Muslim campaigns in Syria (under the Rashidun Caliphate) brought regions including Damascus under Muslim rule and shaped the Levant’s religious and cultural landscape for centuries.",
  "battle-khaybar":
    "The Expedition to Khaybar (7 AH / 628 CE) targeted the fortified Jewish settlements north of Medina. After siege and negotiation, terms were agreed; it is noted in hadith literature for agricultural arrangements and later interactions.",
  "battle-mutah":
    "The Expedition of Mutah (8 AH / 629 CE) was a campaign toward Byzantine-allied territory in the Levant. Several prominent companions were martyred; Khalid ibn al-Walid’s leadership in withdrawal is often highlighted in the sirah.",
  "battle-tabuk":
    "The Expedition of Tabuk (Rajab 9 AH / 631 CE) was a large northern march toward Byzantine frontiers. Many companions pledged hardship; hypocrites’ excuses are addressed in the Quran (Surah At-Tawbah).",
  "battle-conquest-of-persia":
    "The Muslim conquest of Persia followed Qadisiyyah and other engagements, ending Sassanid rule and integrating Persian lands into the expanding Muslim polity.",
  "battle-ridda-wars":
    "The Ridda (apostasy) wars under Abu Bakr (11–12 AH) reasserted Medina’s authority over tribes that withheld zakat or broke allegiance after the Prophet’s ﷺ passing—critical for preserving the unity of the Ummah.",
  "battle-siffin":
    "Siffin (37 AH) was a prolonged engagement between Ali and Muawiyah’s camps. Arbitration after Quranic mediation is a central theme in early Islamic political history.",
  "battle-siege-of-constantinople":
    "Muslim sieges of Constantinople span several campaigns (e.g. Umayyad and later Ottoman). They reflect long-term frontier conflict between the Muslim world and the Byzantine Empire.",
  "battle-yamama":
    "The Battle of Yamama (12 AH) against Musaylimah helped secure eastern Arabia; many huffaz (Quran memorizers) were martyred, contributing to urgency in compiling the Quran during Abu Bakr’s caliphate.",
  "battle-conquest-of-egypt":
    "The Muslim conquest of Egypt (under Amr ibn al-As, 18–21 AH) brought North Africa into the Caliphate and established Fustat (later Cairo) as a major Islamic center.",
  "battle-expedition-to-syria":
    "Early Syrian expeditions under the Rashidun extended Muslim rule through the Levant, building on victories such as Yarmouk.",
  "battle-cyprus-campaign":
    "Byzantine-era campaigns toward Cyprus appear in early Islamic naval and frontier history as part of Mediterranean expansion.",
  "battle-yarmouk":
    "The Battle of Yarmouk (15 AH / 636 CE) was a decisive Muslim victory over Byzantine forces near the Yarmouk River, opening Greater Syria to Muslim rule.",
  "battle-conquest-of-north-africa":
    "Later conquests spread Islam across North Africa, connecting the Maghrib to the wider Islamic world.",
  "battle-siege-of-mecca":
    "Later sieges or conflicts involving Mecca appear in various periods; the early conquest under the Prophet ﷺ remains the foundational peaceful opening of the city to Islam.",
  "battle-conquest-of-bahrain":
    "The eastern Arabian region of Bahrain was brought under Muslim administration in the early caliphal period as part of consolidating the Arabian Peninsula.",
  "battle-bir-mauna":
    "The expedition of Bi’r Ma’una (4 AH) ended in treachery against Muslim envoys; the Prophet ﷺ prayed and Quranic consolation followed (Surah Al Imran).",
  "location-makkah":
    "Mecca (Makkah) is the holiest city in Islam: birthplace of the Prophet Muhammad ﷺ, home of the Kaaba, and qiblah for prayer. Hajj and Umrah rites center here.",
  "location-madinah":
    "Medina (Madinah al-Munawwarah) is where the Prophet ﷺ migrated (Hijrah) and established the first Muslim community. His resting place is in the Rawdah of Masjid an-Nabawi.",
  "location-palestine":
    "Palestine (including Bayt al-Maqdis / Jerusalem) is sacred in Islam: the Isra and Mi’raj, Al-Aqsa Mosque, and many prophetic events are associated with the region.",
  "location-egypt":
    "Egypt holds a long place in Quranic narrative (Musa عليه السلام) and became a major center of Islamic civilization after the early conquests.",
  "location-yemen":
    "Yemen was known to the Prophet ﷺ; delegations (wafd) came to Medina, and the region integrated into the expanding Muslim polity.",
  "location-iraq":
    "Iraq (Mesopotamia) became a heartland of Islamic scholarship and empire after Qadisiyyah and the founding of Kufa and Basra.",
  "location-mesopotamia":
    "Mesopotamia (Iraq) bridges prophetic history and the later Abbasid golden age of learning.",
  "location-madyan":
    "Madyan is associated with the story of Shuayb عليه السلام in the Quran.",
  "location-sinai":
    "The Sinai region is linked to Musa عليه السلام and the revelation to Bani Israil in Islamic tradition.",
  "location-paradise":
    "Al-Jannah (Paradise) is the eternal abode promised to the righteous in the Quran and Sunnah.",
  "location-earth":
    "The Earth is created by Allah; humanity is entrusted as stewards (khilafah) as described in the Quran.",
  "location-sodom":
    "The people of Lut عليه السلام are warned against in the Quran as a lesson in divine justice.",
  "location-nineveh":
    "Nineveh is associated with the mission of Yunus عليه السلام in Quranic narrative.",
  "location-al-ahqaf":
    "Al-Ahqaf is mentioned in the Quran in connection with the people of Ad.",
  "location-al-hijr":
    "Al-Hijr (Hegra / Madain Salih) is linked to Thamud and the Prophet Salih عليه السلام.",
  "location-madain-salih":
    "Madain Salih (Al-Hijr) preserves Thamudic ruins; the Quran narrates Thamud’s rejection of Salih عليه السلام.",
};

function buildMapHref(loc: IslamicLocation, graphId: string): string {
  const params = new URLSearchParams();
  params.set("view", "map");
  params.set("location", loc.id);
  params.set("entity", graphId);
  return `/explore?${params.toString()}`;
}

/**
 * Overview text + optional year/location/map link for an entity page.
 * Always returns a non-empty summary (uses type-aware fallback if needed).
 */
export function getGraphEntityRichOverview(
  canonicalGraphId: string,
  nodeDisplayName: string,
  nodeType: string
): GraphEntityRichOverview {
  const summaryFromDb = SUMMARIES[canonicalGraphId];
  const loc = getLocationByGraphEntityId(canonicalGraphId);

  let summary = summaryFromDb;
  if (!summary && loc?.description) {
    const extra =
      loc.year != null ? ` (approx. ${loc.year} CE)` : "";
    summary = `${loc.description}${extra}. Open the map below to see where this fits in the Islamic historical landscape.`;
  }
  if (!summary) {
    const typeLabel =
      nodeType === "battle"
        ? "battle or campaign"
        : nodeType === "location"
          ? "place"
          : nodeType.replace(/_/g, " ");
    summary = `${nodeDisplayName} is recorded as a ${typeLabel} in the Islamic knowledge graph. Use the Relations tab for linked people and topics, and Quran & Hadith for scriptural connections where available.`;
  }

  const mapExploreHref = loc ? buildMapHref(loc, canonicalGraphId) : undefined;

  return {
    summary,
    year: loc?.year,
    locationLabel: loc?.name,
    arabic: loc?.arabic,
    mapExploreHref,
  };
}
