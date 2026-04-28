# Knowledge graph — historical integrity

## Rules (maintainers)

1. **Prophet Muhammad ﷺ (node `prophet-muhammad`)**  
   - Only link to events **during his lifetime** (traditionally **before 632 CE / 11 AH**) or to **Quranic mentions**, **miracles**, **places he reached**, or **treaties he concluded**.  
   - **Do not** add generic `associated_with` edges from the Prophet to later battles (e.g. Karbala 680 CE), later empires, or figures born after his time without a clear, cited relation type (e.g. `mentioned_in` in hadith corpus as narrator chain — not “was present at”).

2. **Later battles (e.g. `battle-karbala`)**  
   - Link **participants** with relations such as `participated_in`, `led`, or family ties to **people who were actually there** (e.g. `husayn-ibn-ali` → `battle-karbala`).

3. **Adding edges for “connectivity”**  
   - Prefer accurate semantics over arbitrary `associated_with` to the Prophet. Wrong edges show up in **Explore → Entity Details → Relations** and mislead users.

## Explore → Stories

- Narrative content and steps live in [`lib/explore/islamic-stories.ts`](../lib/explore/islamic-stories.ts) (`ISLAMIC_STORIES`). Align new stories with [`ISLAMIC_HISTORY_TIMELINE`](../lib/references/islamic-history-timeline.ts) via `timelineEventId` and with map pins via `mapLocationId` → [`ISLAMIC_LOCATIONS`](../lib/data/islamic-locations.ts).

## External references (disambiguation)

- **Cave Hira (Makkah)** — `location-cave-hira` / map pin `cave-hira`: Jabal al-Nur; first revelation (Surah al-`Alaq).  
- **Al-Hirah / “Battle of Hira” (Iraq, 633 CE)** — e.g. [Wikipedia: Battle of Hira](https://en.wikipedia.org/wiki/Battle_of_Hira): early **Rashidun** campaign under **Khalid ibn al-Walid** vs **Sasanian** forces near the city of **Al-Hirah**. This is **not** the Cave of Hira near Makkah. Do **not** merge these into `location-cave-hira`.
- **Karbala martyrs (61 AH)** — fuller enumerations appear in Shi`i sources such as [Al-Islam: names in Ziyarah al-Nahiyyah](https://al-islam.org/sorrow-and-sufferings-noorali-s-merchant/names-martyrs-who-sacrificed-their-lives-karbala-sake-lofty). The graph includes a **subset** of well-known martyrs as nodes with `participated_in` → `battle-karbala`; extend from that list as needed.

## Map ↔ graph (`lib/map/graph-entity-to-location.ts`)

- **`GRAPH_ENTITY_ALIASES`** may only link a battle/event node to a map pin when it is **geographically correct** (or an intentional regional stand-in, documented here). Removed misleading aliases (e.g. Camel / Siffin / Qadisiyyah → Karbala; Tabuk → Taif). Until real coordinates exist in `ISLAMIC_LOCATIONS`, those entities simply **won’t** resolve to a map fly-to — better than a wrong pin.

## Fix log

| Date | Issue | Correction |
|------|--------|------------|
| 2026-03 | `prophet-muhammad` → `battle-karbala` implied the Prophet was at Karbala | Edge **removed**. Added `husayn-ibn-ali` `participated_in` `battle-karbala`. |
| 2026-03 | `zaynab-bint-ali` `parent_of` `prophet-muhammad`, `ali`, `abbas`, `umm-kulthum` | **Removed** (wrong direction or nonsensical). Kept `parent_of` `aun` where it matches children in the graph. |
| 2026-03 | `ali-ibn-abi-talib` `father in law` `prophet-muhammad` (inverted) | Replaced with `prophet-muhammad` `father_in_law_of` `ali-ibn-abi-talib`. |
| 2026-03 | Map aliases sent many battles to wrong cities | **Cleared** `GRAPH_ENTITY_ALIASES`. Map pins now come only from `ISLAMIC_LOCATIONS[].graphEntityIds` (accurate sites). |
| 2026-03 | `location-cave-hira` / `treaty-hudaybiyyah` showed only the Prophet ﷺ in Explore → Relations | Added `quran-96-1` → cave (first revelation); **Hudaybiyyah**: `participated_in` for the main Sahaba caravan (same core list as Badr minus martyrs before 6 AH), wives on the journey, `quran-48-29`, and `suhayl-ibn-amr` `negotiated_for` the treaty. **Karbala**: added `participated_in` for `abbas-ibn-ali`, `zaynab-bint-ali`, `ali-ibn-husayn` (plus existing `husayn-ibn-ali`). *Uhud* / *Khandaq* already had parallel `participated_in` edges to Badr in `edges.json`. |
| 2026-03 | Karbala participants vs full martyr lists | Added **15** graph nodes (Ahl al-Bayt + companions) from common Karbala enumerations (incl. Ziyarah al-Nahiyyah–style names on [Al-Islam](https://al-islam.org/sorrow-and-sufferings-noorali-s-merchant/names-martyrs-who-sacrificed-their-lives-karbala-sake-lofty)) with `participated_in` → `battle-karbala`. Documented **Cave Hira vs Battle of Al-Hirah (633)** ([Wikipedia](https://en.wikipedia.org/wiki/Battle_of_Hira)) in `islamic-locations` + this doc. |
