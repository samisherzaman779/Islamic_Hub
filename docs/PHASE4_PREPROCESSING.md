# PHASE 4 — Data Preprocessing Pipeline

## Design Summary

- **Repository pattern:** RAG never reads raw JSON. Uses `IChunkRepository` only.
- **Standalone script:** Runs outside Next.js (`npm run preprocess`).
- **Chunk ID system:** Deterministic IDs for retrieval and citation.
- **Ayah-safe + Hadith-safe chunking:** Preserves boundaries.
- **Urdu normalization:** NFC, whitespace, variant mapping.
- **Embedding-ready payloads:** `{ id, text, metadata, type }`.

---

## Architecture

```
data/raw/                    ← Raw input (from PDF extraction)
  quran.json
  hadith.json

        ↓  npm run preprocess  (standalone, NOT Next.js)

scripts/preprocess/
  run.ts         → Main entry
  validation.ts  → Metadata integrity
  chunking.ts    → Ayah-safe, Hadith-safe
  urdu-normalize.ts
  chunk-id.ts

        ↓  Output

data/processed/
  chunks.json    ← Embedding-ready (only source for RAG)

        ↓  Repository (lib/data)

ProcessedChunkRepository  ← RAG uses this, never raw JSON
```

---

## Chunk ID System (Deterministic + Hash-based)

| Type | Format | Example |
|------|--------|---------|
| Quran (single) | `quran:{surah}:{ayah}:{hash}` | `quran:1:1:a1b2c3d4` |
| Quran (multi) | `quran:{surah}:{start}-{end}:{hash}` | `quran:2:1-5:e5f6g7h8` |
| Hadith | `hadith:{collection}:{book}:{number}:{hash}` | `hadith:bukhari:1:1:i9j0k1l2` |

Hash = first 8 chars of SHA-256(content), ensures same content → same ID.

---

## Chunking Strategy

| Source | Rule | Token range |
|--------|------|-------------|
| Quran | Ayah-safe + Surah-boundary: never split ayah; never cross surah; group until 300–800 tokens | 300–800 |
| Hadith | Hadith-safe: 1 hadith = 1 chunk | N/A |

## Embedding Payload

- `embedding_version`: For cache invalidation when embedding model changes
- `ayah_numbers`: Explicit array of ayah numbers in Quran chunks (e.g. `[1, 2, 3]`)

## Normalization

- **Zero-width characters:** ZWJ, ZWNJ, ZWSP, BOM, soft hyphen removed
- **Urdu:** NFC, whitespace collapse, variant mapping

---

## Repository Pattern

```ts
// RAG layer uses this interface — never raw JSON
interface IChunkRepository {
  getAllChunks(): Promise<EmbeddingPayload[]>;
  getChunkById(id: ChunkId): Promise<EmbeddingPayload | null>;
  getChunksByIds(ids: ChunkId[]): Promise<EmbeddingPayload[]>;
  isReady(): boolean;
}
```

---

## Usage

```bash
# 1. Place raw JSON in data/raw/
# 2. Run preprocessing (standalone)
npm run preprocess

# 3. Output: data/processed/chunks.json
# 4. RAG uses ProcessedChunkRepository to read chunks
```
