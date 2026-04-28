# Translation Toggle — Research & Implementation Plan

## 1. Root Cause: Hadith mein English Translation kyu nahi aa rahi

### Investigation Summary

| Layer | Quran | Hadith | Issue |
|-------|-------|--------|-------|
| **Schema** | `english_translation` optional | `english_translation` absent | HadithChunkMetadata & RawHadith don't have the field |
| **Data Source** | Al-Quran Cloud (Urdu + English) | fawazahmed0/hadith-api (Arabic + Urdu only) | Ingest script fetches only `ara-*` and `urd-*` editions |
| **API** | Returns `englishTranslation` | Returns only `urduTranslation` | Hadith API & Search API don't return English |
| **UI** | AyahCard shows both | HadithCard shows only Urdu | HadithCard has no `englishTranslation` prop |

### Data Source

- **fawazahmed0/hadith-api** has English editions: `eng-bukhari`, `eng-muslim`, `eng-abudawud`, `eng-tirmidhi`, `eng-nasai`, `eng-ibnmajah`, `eng-malik`
- Current ingest script (`fetch-hadith-fawaz.ts`) only merges Arabic + Urdu
- No English fetch or merge logic

---

## 2. Translation Toggle — UI/UX Options

### Option A: Segmented Control (Recommended)
- **Pattern**: Two segments — "Urdu" | "English"
- **Pros**: Clear, familiar, single-tap switch
- **Cons**: None significant
- **Usage**: Tabs, TabsList, TabsTrigger from shadcn

### Option B: Dropdown
- **Pattern**: "Translation: Urdu ▼" dropdown
- **Pros**: Extensible for more languages later
- **Cons**: Extra click, less discoverable

### Option C: Toggle Switch
- **Pattern**: "Urdu" ⟷ "English" switch
- **Pros**: Compact
- **Cons**: Can feel less clear than segments

### Option D: Toggle Group (Radix)
- **Pattern**: `ToggleGroup` with `type="single"` — "Urdu" | "English"
- **Pros**: Accessible, keyboard-friendly
- **Cons**: Similar to Option A

### Recommendation: **Option A — Segmented Control**

- Best UI/UX for binary choice
- Familiar pattern (e.g. language switchers)
- Works well with shadcn Tabs
- User preference: localStorage or URL param for persistence

---

## 3. Implementation Plan

### Phase 1: Add English Translation to Hadith (Data Layer)

1. **Schema** (`types/schema.ts`)
   - Add `english_translation?: string` to `RawHadith`
   - Add `english_translation?: string` to `HadithChunkMetadata`

2. **Ingest** (`scripts/ingest/fetch-hadith-fawaz.ts`)
   - Add `eng` key to COLLECTIONS (e.g. `eng: "eng-bukhari"`)
   - Fetch Arabic + Urdu + English
   - Merge by hadith number

3. **Chunking** (`scripts/preprocess/chunking.ts`)
   - Include `english_translation` in Hadith chunk metadata

4. **APIs**
   - `app/api/hadith/collections/[id]/route.ts`: Return `englishTranslation`
   - `app/api/search/route.ts`: Return `englishTranslation` for hadith results

### Phase 2: Translation Toggle (UI Layer)

5. **Context + Hook**
   - Create `TranslationContext` with `language: "urdu" | "english"`
   - Persist in localStorage
   - Provide `useTranslationLanguage()` hook

6. **Toggle Component**
   - `TranslationToggle` — Segmented control (Urdu | English)
   - Place in Navbar or a shared header area

7. **Cards**
   - `AyahCard`: Show only selected language (urdu or english)
   - `HadithCard`: Add `englishTranslation` prop, show only selected language

8. **Other Pages**
   - QuranPageView (full Quran page)
   - Search results (Explore)
   - Chat citations

### Phase 3: Re-ingest & Rebuild

9. Run `npm run ingest:hadith` (or all collections)
10. Run `npm run preprocess`
11. Run `npm run rebuild-index`

---

## 4. File Changes Summary

| File | Change |
|------|--------|
| `types/schema.ts` | Add `english_translation?` to RawHadith, HadithChunkMetadata |
| `scripts/ingest/fetch-hadith-fawaz.ts` | Fetch English editions, merge |
| `scripts/preprocess/chunking.ts` | Include english_translation in hadith metadata |
| `app/api/hadith/collections/[id]/route.ts` | Return englishTranslation |
| `app/api/search/route.ts` | Return englishTranslation for hadith |
| `components/cards/HadithCard.tsx` | Add englishTranslation, use toggle |
| `components/cards/AyahCard.tsx` | Use toggle to show one language |
| `contexts/TranslationContext.tsx` | New — language state + persistence |
| `components/TranslationToggle.tsx` | New — segmented control |
| `components/layout/Navbar.tsx` | Add TranslationToggle |

---

## 5. Default Behavior

- **Default**: Urdu (matches current Urdu-first audience)
- **Persistence**: localStorage key `translation-language` = `"urdu"` | `"english"`
- **Fallback**: If only one translation exists (e.g. old hadith data), show that one regardless of toggle
