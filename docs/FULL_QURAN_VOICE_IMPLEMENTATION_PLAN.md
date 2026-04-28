# Full Quran Page – Voice Features Implementation Plan

## 1. Current State Audit

### Surah Page (`/quran/surah/[id]`) – Reference Implementation
| Component | Purpose |
|-----------|---------|
| `ReciterProvider` | Global reciter state |
| `SurahPlaybackProvider` | Playback state (currentIndex, isFullSurahMode) |
| `SurahPlayerBar` | Play Full Surah, Pause, Prev, Next, Reciter dropdown |
| `AyahCard` | Wraps each ayah with `AyahInlinePlayer` |
| `AyahInlinePlayer` | Per-ayah play, word highlighting, Bismillah logic |
| `useSurahPlayback` | Hook: playSurah, pause, playNext/Prev, onAyahEnd |
| `audio-manager` | Single global audio, stop handler, registerActiveAudio |

### Full Quran Page (`/quran/full`) – Current State
| Component | Status |
|-----------|--------|
| `QuranPageView` | Renders ayahs as static text (no audio) |
| Page structure | 604 pages, each page has `ayahs[]` with `{surah, ayah, arabic, urduTranslation, englishTranslation}` |
| Data source | `/api/quran/pages/[page]` |
| Layout | Card with header (surah, page), juz, ayah list with separators |

**Gap:** No `AyahInlinePlayer`, no `ReciterProvider`, no playback bar, no per-ayah or full-page play.

---

## 2. Feature Requirements

### 2.1 Must Have
1. **Per-ayah inline play** – Click play on any ayah → play that ayah only (same as surah page)
2. **Play Full Page** – Top bar: Play Full Page → play ayah 1 → 2 → … → last on current page
3. **Pause / Prev / Next** – Same behavior as surah page
4. **Reciter dropdown** – Mishary Alafasy, Abdul Basit, Sudais, Maher (shared with surah page)
5. **Bismillah logic** – Same rules (surah 2–114 except 9, ayah 1)
6. **Word highlighting** – Same timing/segment system
7. **Reuse** – Same `audio-manager`, `AyahInlinePlayer`, `ReciterContext`

### 2.2 Edge Cases
- **Page change** – When user navigates to another page, stop playback
- **Multi-surah page** – Some pages span surah boundaries (e.g. end of Al-Fatihah + start of Al-Baqarah)
- **Scroll sync** – When ayah changes during full-page play, scroll to active ayah

---

## 3. Implementation Plan (Step by Step)

### Step 1: Add ReciterProvider to Full Quran Page
**File:** `app/quran/full/page.tsx`

- Wrap `FullQuranContent` with `ReciterProvider` (same as surah page)
- Ensures reciter selection is available and shared

---

### Step 2: Create usePagePlayback Hook
**File:** `hooks/usePagePlayback.ts` (new)

- Same logic as `useSurahPlayback` but:
  - `totalAyahs` = `ayahs.length` (current page)
  - `currentIndex` = 0-based index in page ayahs
  - `playPage(startIndex)`, `playNextAyah`, `playPrevAyah`, `pause`, `stop`
  - `onAyahEnd` → advance to next ayah or stop at end
- Scroll target: `ayah-page-${currentIndex}` (or similar)
- **Reset on page change:** When `page` changes, call `stop()` and reset state

---

### Step 3: Create PagePlaybackContext
**File:** `contexts/PagePlaybackContext.tsx` (new)

- `PagePlaybackProvider` with props: `page`, `ayahs` (or `totalAyahs`)
- `usePagePlaybackContext()` hook
- When `page` or `ayahs` change, reset playback state

---

### Step 4: Create PagePlayerBar Component
**File:** `components/audio/PagePlayerBar.tsx` (new)

- Same UI as `SurahPlayerBar`: Play Full Page, Pause, Prev, Next, ReciterSelector
- Uses `usePagePlaybackContext()`
- Shows "Ayah X / Y" when playing
- Sticky under header, glass/blur style

---

### Step 5: Integrate AyahInlinePlayer into QuranPageView
**File:** `components/quran/QuranPageView.tsx`

- Wrap each ayah block with a container that has `id="ayah-page-${i}"`
- Add `AyahInlinePlayer` for each ayah (needs `surah`, `ayah`, `arabic`)
- Pass from parent (via context or props):
  - `isActiveFromSurahPlayer` → `isActiveFromPagePlayer` (currentIndex === i && isFullPageMode)
  - `onAyahEnd`
  - `globalReciter`
  - `onUserInitiatedPlay` (pause)
- **Layout:** Add play button below/next to Arabic text (compact, similar to AyahCard)
- **Note:** QuranPageView has different structure – may need a small wrapper like `PageAyahBlock` that combines arabic + translation + AyahInlinePlayer

---

### Step 6: Wire Full Quran Page
**File:** `app/quran/full/page.tsx`

- Wrap content with `ReciterProvider`
- When `data` is loaded, wrap with `PagePlaybackProvider` (page, totalAyahs: data.ayahs.length)
- Add `PagePlayerBar` above `QuranPageView`
- Pass playback context to `QuranPageView` (or use context so QuranPageView reads it)
- **On page change:** `fetchPage` runs → new data → PagePlaybackProvider gets new totalAyahs → reset playback

---

### Step 7: Page Change = Stop Playback
**File:** `hooks/usePagePlayback.ts` or `PagePlaybackContext`

- `useEffect` on `page` or `ayahs`: when they change, call `stop()` and `setIsFullSurahMode(false)`

---

### Step 8: Optional – Increase Content Width
**File:** `app/quran/full/page.tsx`

- Content already has `max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl`
- Can align with surah page if needed

---

## 4. File Summary

### New Files
| File | Purpose |
|------|---------|
| `hooks/usePagePlayback.ts` | Page-level playback hook |
| `contexts/PagePlaybackContext.tsx` | Page playback context |
| `components/audio/PagePlayerBar.tsx` | Top control bar for Full Quran |

### Modified Files
| File | Changes |
|------|---------|
| `app/quran/full/page.tsx` | ReciterProvider, PagePlaybackProvider, PagePlayerBar |
| `components/quran/QuranPageView.tsx` | Add AyahInlinePlayer per ayah, ids for scroll, playback props |

### Reused (No Changes)
- `AyahInlinePlayer`
- `ReciterSelector`
- `ReciterContext`
- `audio-manager`
- `lib/audio/quran-audio.ts`
- `lib/audio/quran-timing.ts`
- `lib/quran/bismillah.ts`

---

## 5. Data Flow

```
Full Quran Page
  └─ ReciterProvider
       └─ FullQuranContent
            └─ PagePlaybackProvider (page, totalAyahs)
                 ├─ PagePlayerBar (Play Full Page, Pause, Prev, Next, Reciter)
                 └─ QuranPageView
                      └─ For each ayah:
                           └─ PageAyahBlock (or inline)
                                ├─ Arabic + Bismillah
                                ├─ AyahInlinePlayer (surah, ayah, arabic, ...)
                                └─ Translation
```

---

## 6. Testing Checklist

- [ ] Click inline play on ayah → only that ayah plays
- [ ] Click "Play Full Page" → plays ayahs 1 → 2 → … → end
- [ ] Pause from top bar → audio stops
- [ ] Prev/Next → correct ayah plays
- [ ] Change reciter → audio restarts with new reciter
- [ ] Change page → playback stops
- [ ] Bismillah plays for ayah 1 of surahs 2–114 (except 9)
- [ ] Word highlighting works
- [ ] Scroll sync when ayah changes

---

## 7. Implementation Order

1. **Step 1** – ReciterProvider
2. **Step 2** – usePagePlayback
3. **Step 3** – PagePlaybackContext
4. **Step 4** – PagePlayerBar
5. **Step 5** – QuranPageView + AyahInlinePlayer
6. **Step 6** – Wire page + providers
7. **Step 7** – Page change stop
8. **Step 8** – Width/layout tweaks (optional)

---

*Plan ready for implementation. Proceed step by step as listed.*
