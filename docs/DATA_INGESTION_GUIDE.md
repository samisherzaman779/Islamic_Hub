# Quran Data Ingestion Guide — PDF, URL, aur Line-by-Line Alignment

## Sawal: "Is line ka yehi tarjuma hai" — Kaise ensure karein?

### Short Answer

**Alignment ka raaz:** Har ayah ek **single record** hai jisme `arabic` aur `urdu_translation` saath saath hain. Jab aap `{ surah: 1, ayah: 1, arabic: "...", urdu_translation: "..." }` format use karte hain, to **surah + ayah** unique identifier hai — is line (ayah) ka yehi tarjuma hai, guaranteed.

---

## 1. Required JSON Format (Line-by-Line Pairing)

```json
[
  {
    "surah": 1,
    "ayah": 1,
    "arabic": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    "urdu_translation": "اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے"
  },
  {
    "surah": 1,
    "ayah": 2,
    "arabic": "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    "urdu_translation": "سب تعریفیں اللہ کے لیے ہیں جو تمام جہانوں کا پروردگار ہے"
  }
]
```

**Key:** Har object = 1 ayah = 1 Arabic line + 1 Urdu line. Order aur pairing schema se fix hai.

---

## 2. Data Sources aur Processing

### A. URL se (Recommended — Easiest)

Agar URL JSON API hai (e.g., Tanzil, Quran.com):

1. **Fetch** JSON from URL
2. **Map** to our schema: `{ surah, ayah, arabic, urdu_translation }`
3. **Save** to `data/raw/quran.json`
4. **Run** `npm run preprocess`

**Example APIs:**
- Tanzil: `https://api.alquran.cloud/v1/quran/ur.maududi` (Urdu)
- Quran.com API: structured JSON with surah, verse, text, translation

### B. PDF se (Complex)

PDF se direct extraction mushkil hai kyunke:
- Layout har PDF ka alag hota hai
- OCR errors (Arabic/Urdu)
- Line boundaries unclear

**Options:**

| Approach | Pros | Cons |
|----------|------|------|
| **Manual JSON** | 100% accurate | Time-consuming |
| **PDF → Text → Parse** | Automated | Layout-dependent, error-prone |
| **Use verified JSON** | Correct, ready | PDF skip karo, JSON use karo |

**Agar PDF zaroori hai:** Use a tool like `pdf-parse` to extract text. Agar PDF format fixed hai (e.g., "Arabic\nUrdu\n" repeat), to regex se pair bana sakte hain. Par har PDF ka parser alag hoga.

**Best practice:** PDF se manually verify karke JSON export karo, ya verified digital source (Tanzil, etc.) use karo.

### C. Local JSON File (Current)

`data/raw/quran.json` ya `quran.sample.json` — already correct format. Bas `npm run preprocess` chalao.

---

## 3. Processing Pipeline (Current Flow)

```
Raw JSON (per-ayah)
    ↓
Validation (surah/ayah bounds)
    ↓
Chunking (ayah-safe, surah-boundary)
    ↓
chunks.json (embedding-ready)
```

**Chunking:** Multiple ayahs ko RAG efficiency ke liye ek chunk mein combine kiya ja sakta hai. Metadata mein `ayah_numbers: [1,2,3]`, `arabic`, `urdu_translation` stored hain. Display ke liye hum chunks ko use karte hain — agar 1 chunk = 1 ayah ho to perfect line-by-line; agar multiple ayahs ho to combined block dikhta hai.

---

## 4. Web par Display

**Current:** `/api/quran/surahs/[id]` chunks se ayahs return karta hai. Har "ayah" entry = `{ ayahNumber, arabic, urduTranslation }`. `AyahCard` component inhe render karta hai:

- Arabic (font-arabic, RTL)
- Urdu translation (RTL)

**Line-by-line:** Jab 1 chunk = 1 ayah ho, tab perfect line-by-line. Jab chunk multiple ayahs combine kare, tab ek card mein multiple ayahs (combined arabic + combined urdu) dikhte hain. Order preserved hai (pehla arabic block = pehla urdu block) lekin visual line-by-line nahi.

**True line-by-line display:** Raw `quran.json` (per-ayah) ko display API ke liye use karo — har ayah alag card. Ya chunking ko 1-ayah-per-chunk karo (RAG ke liye zyada chunks, par display perfect).

---

## 5. Summary

| Step | Kya karein |
|------|------------|
| **Data source** | URL (JSON API) best. PDF avoid ya manual verify. |
| **Format** | `{ surah, ayah, arabic, urdu_translation }` per record |
| **Alignment** | Schema se guaranteed — 1 record = 1 Arabic + 1 Urdu pair |
| **Process** | `npm run preprocess` → chunks.json |
| **Display** | AyahCard shows arabic + urduTranslation per entry |
| **Rebuild** | `npm run rebuild-index` for RAG |

---

## 6. URL Ingestion Script

```bash
npx tsx scripts/ingest/from-url.ts <url>
```

Example:
```bash
npm run ingest:url -- https://example.com/quran-urdu.json
```

Script:
1. Fetches JSON from URL
2. Maps to `{ surah, ayah, arabic, urdu_translation }`
3. Writes to `data/raw/quran.json`
4. Supports: array, `data.ayahs`, `surahs[].ayahs`, etc.

**Next steps:** `npm run preprocess` → `npm run rebuild-index`
