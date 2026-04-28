# PHASE 5 — Embeddings + Vector Storage (RAG)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  RAG (lib/rag/)                                                  │
│  retrieveRelevantContext(query, embeddingService, vectorStore)   │
│  Uses IVectorStore interface — NOT coupled to FAISS             │
└────────────────────────────┬────────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│ IEmbeddingService│  │  IVectorStore   │  │ IChunkRepository │
│ (embedding gen)  │  │  (search)       │  │ (chunks only)    │
└────────┬────────┘  └────────┬────────┘  └──────────────────┘
         │                    │
         ▼                    ▼
┌─────────────────┐  ┌─────────────────┐
│ MockEmbedding   │  │ LocalJsonVectorStore│
│ (or Xenova)     │  │ (JSON, cosine sim)  │
└─────────────────┘  └─────────────────┘
```

## Key Design

| Requirement | Implementation |
|-------------|----------------|
| **embedding_version validation** | Search filters by `embedding_version`; only returns matching chunks |
| **Vector-store abstraction** | `IVectorStore` interface; RAG never imports FAISS |
| **Local JSON implementation** | `LocalJsonVectorStore` — JSON persistence, cosine similarity (not FAISS) |
| **Embedding separate from indexing** | `buildIndex()` uses `IEmbeddingService`; indexer does not embed |
| **Rebuild index command** | `npm run rebuild-index` |
| **Retrieval order** | search (topK×3) → filter (content) → threshold → final topK |
| **Similarity threshold** | `threshold` option (default 0.65); results below filtered out |
| **buildContextString** | Token cap enforcement for LLM context |
| **top_k with metadata** | Returns `{ chunks: [{ payload, score }] }` |

## Usage

### 1. Preprocess (if needed)

```bash
npm run preprocess
```

### 2. Rebuild index

```bash
npm run rebuild-index
```

Output: `data/processed/vector-index.json`

### 3. Retrieve (in API/agents)

```ts
import { retrieveRelevantContext, buildContextString } from "@/lib/rag";
import { MockEmbeddingService } from "@/lib/embeddings";
import { LocalJsonVectorStore } from "@/lib/vector-store";

const embeddingService = new MockEmbeddingService();
const vectorStore = new LocalJsonVectorStore();

const { chunks } = await retrieveRelevantContext(
  "What does the Quran say about patience?",
  embeddingService,
  vectorStore,
  { topK: 5, threshold: 0.65, filters: { quranOnly: true } }
);

const context = buildContextString(chunks, 1500); // token cap
```

## IVectorStore Interface

```ts
interface IVectorStore {
  add(payloads: Array<{ payload: EmbeddingPayload; vector: number[] }>): Promise<void>;
  search(queryVector: number[], options?: VectorStoreSearchOptions): Promise<SearchResult[]>;
  rebuild(): Promise<void>;
  isReady(): boolean;
}
```

## VectorStoreSearchOptions

- `topK` — Max results (default 10)
- `threshold` — Min similarity 0–1 (default 0)
- `embeddingVersion` — Filter by version (default EMBEDDING_VERSION)

## buildContextString

Builds a context string from retrieved chunks with token cap enforcement. Stops adding chunks when `maxTokens` is reached.

```ts
buildContextString(chunks: Array<{ payload: EmbeddingPayload; score: number }>, maxTokens: number): string
```
