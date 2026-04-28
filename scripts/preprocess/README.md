# Preprocessing Pipeline (Phase 4)

**Standalone script — does NOT run inside Next.js runtime.**

## Usage

```bash
npm run preprocess
```

Or directly:

```bash
npx tsx scripts/preprocess/run.ts
```

Run from project root. Requires `data/raw/quran.json` and/or `data/raw/hadith.json`.

### Jafari Urdu (Thaqalayn has English only)

The Thaqalayn API does not include Urdu text. After ingesting `data/raw/hadith-jafri/*.json`, run (requires `GROQ_API_KEY`):

```bash
npm run fill:jafri-urdu
```

This translates English → Urdu via Groq for each Jafari hadith that still lacks Urdu. Then run `npm run preprocess` and `npm run rebuild-index`. Use `--file=al-faqih.json` or `--max=100` for partial runs.

## Input

| File | Format |
|------|--------|
| `data/raw/quran.json` | Array of `{ surah, ayah, arabic, urdu_translation, tafseer? }` |
| `data/raw/hadith.json` | Array of `{ collection, book, hadith_number, arabic, urdu_translation, reference }` |

## Output

`data/processed/chunks.json`:

```json
{
  "chunks": [
    {
      "id": "quran:1:1",
      "text": "...",
      "metadata": { "type": "quran", "surah": 1, "ayahStart": 1, "ayahEnd": 1, ... },
      "type": "quran"
    }
  ],
  "meta": { "quranChunks": N, "hadithChunks": M, "total": N+M }
}
```

## Chunk ID System (Deterministic + Hash-based)

- **Quran (single):** `quran:{surah}:{ayah}:{hash}`
- **Quran (multi):** `quran:{surah}:{start}-{end}:{hash}`
- **Hadith:** `hadith:{collection}:{book}:{number}:{hash}`

Hash = SHA-256(content) first 8 hex chars.

## Chunking Strategy

- **Ayah-safe + Surah-boundary:** Never splits an ayah; never crosses surah boundaries. Groups consecutive ayahs within same surah until 300–800 tokens.
- **Hadith-safe:** 1 hadith = 1 chunk.

## Normalization

- Zero-width character removal (ZWJ, ZWNJ, ZWSP, BOM, soft hyphen)
- Urdu: NFC, whitespace collapse, variant mapping

## RAG Access

RAG must **NOT** read raw JSON. Use `ProcessedChunkRepository` from `lib/data`.
