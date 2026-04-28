# Data Sources

## Hadith (Authentic — fawazahmed0/hadith-api)

**Source:** https://github.com/fawazahmed0/hadith-api

**Collections (Urdu + Arabic):** Sahih Bukhari, Sahih Muslim, Sunan Abu Dawud, Tirmidhi, Nasai, Ibn Majah, Muwatta Malik.

```bash
npm run ingest:hadith bukhari   # Sahih Bukhari
npm run ingest:hadith muslim    # Sahih Muslim
npm run ingest:hadith all       # All collections
```

---

## Quran PDF (Archive.org)

**URL:** https://dn790008.ca.archive.org/0/items/quran-shareef-with-urdu-translation/quran-shareef-with-urdu-translation.pdf

### Option A: Manual download + local ingest

1. Download the PDF from the URL above (browser se download karein)
2. Save it here: `data/sources/quran-shareef-urdu.pdf` (or project root)
3. Run:
   ```bash
   npm run ingest -- --format=pdf --source=./data/sources/quran-shareef-urdu.pdf --type=quran
   ```

### Option B: Use Al-Quran Cloud API (recommended — no PDF parsing)

Pre-built Quran (Arabic + Urdu Maududi) fetch karein:

```bash
npm run ingest:quran-cloud
```

Ye script Al-Quran Cloud API se Arabic (Uthmani) + Urdu (Maududi) fetch karke `data/raw/quran.json` mein save karega.

---

## After ingest

```bash
npm run preprocess
npm run rebuild-index
```
