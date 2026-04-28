# Quran & Hadith Data Setup

## Quick Start (Recommended)

Project folder mein **Command Prompt** ya **PowerShell** khol kar ye commands chalao:

```bash
cd "D:\Projects\PP\Qur'an+Hadees_Platform_+_AI-Bot"

# 1. Quran fetch (Arabic + Urdu Maududi from Al-Quran Cloud API)
npm run ingest:quran-cloud

# 2. Hadith fetch (Sahih Bukhari + Muslim, etc. from fawazahmed0/hadith-api)
npm run ingest:hadith bukhari
# ya sab collections: npm run ingest:hadith all

# 3. Preprocess (chunks + validation)
npm run preprocess

# 4. Rebuild vector index (AI search ke liye)
npm run rebuild-index
```

**Alternative:** Double-click `scripts/run-full-ingest.bat` — ye teeno steps ek saath chalayega.

### Page-by-Page Quran View (604 pages)

Full Quran browse (`/quran/full`) uses the standard 604-page Medina Mushaf layout. Page mapping is fetched from Al-Quran Cloud API on first use. To pre-generate `data/meta/pages.json`:

```bash
npm run fetch:pages
```

---

## Authentic Hadith Sources

**Source:** [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api) — Free, no rate limit, verified collections.

**Urdu collections:** Sahih Bukhari, Sahih Muslim, Sunan Abu Dawud, Tirmidhi, Nasai, Ibn Majah, Muwatta Malik.

```bash
# Single collection (default: Bukhari)
npm run ingest:hadith bukhari
npm run ingest:hadith muslim

# All collections
npm run ingest:hadith all
```

Output: `data/raw/hadith.json` (Arabic + Urdu line-by-line)

---

## Archive.org PDF (Quran Shareef with Urdu Translation)

**URL:** https://dn790008.ca.archive.org/0/items/quran-shareef-with-urdu-translation/quran-shareef-with-urdu-translation.pdf

Archive.org automated requests block karta hai, isliye:

1. Browser se PDF download karein
2. Save karein: `data/sources/quran-shareef-urdu.pdf`
3. Run:
   ```bash
   npm run ingest -- --format=pdf --source=./data/sources/quran-shareef-urdu.pdf --type=quran
   npm run preprocess
   npm run rebuild-index
   ```

**Note:** PDF parsing layout-dependent hai. Agar output sahi na ho to `npm run ingest:quran-cloud` use karein (pre-structured data).

---

## Other Formats

| Format | Command |
|--------|---------|
| **URL (JSON)** | `npm run ingest -- --format=url --source=https://...` |
| **CSV** | `npm run ingest -- --format=csv --source=./quran.csv` |
| **DOCX** | `npm run ingest -- --format=docx --source=./quran.docx` |
| **PDF (local)** | `npm run ingest -- --format=pdf --source=./quran.pdf` |
| **PDF (URL)** | `npm run ingest -- --format=pdf --source=https://...` *(agar host allow kare)* |

---

## Output Files

| File | Purpose |
|------|---------|
| `data/raw/quran.json` | Line-by-line Arabic + Urdu (display) |
| `data/raw/hadith.json` | Hadith data (agar hai) |
| `data/processed/chunks.json` | RAG chunks |
| `data/processed/vector-index.json` | AI search index |
