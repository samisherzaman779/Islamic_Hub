# Architecture Overview — Quran & Hadith AI Platform

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  USER                                                                        │
│  /chat page → Input query → Submit                                            │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  API LAYER — app/api/chat/route.ts                                           │
│  POST { query } → runIslamicKnowledgeAgent(query, opts)                       │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  ORCHESTRATOR — lib/agents/orchestrator.ts                                   │
│  1. RetrievalAgent: RAG retrieval (topK×3, threshold 0.65)                    │
│  2. ScholarAgent: Groq LLM → { answer, citations }                           │
│  3. ExplanationAgent: (optional enrichment)                                  │
└──────────────┬──────────────────────────────────────┬───────────────────────┘
               │                                      │
               ▼                                      ▼
┌──────────────────────────────┐    ┌─────────────────────────────────────────┐
│  RAG LAYER — lib/rag/        │    │  GROQ LAYER — lib/groq/client.ts         │
│  • retrieveRelevantContext   │    │  • chatCompletion(messages)             │
│  • buildContextString(2000)  │    │  • Retry + timeout                       │
│  • embedding_version filter  │    │  • JSON response validation             │
└──────────────┬───────────────┘    └─────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  EMBEDDINGS — lib/embeddings/                                                 │
│  IEmbeddingService.embed(text) → vector                                       │
│  MockEmbeddingService (hash-based) | Real: @xenova/transformers                │
└────────────────────────────┬─────────────────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  VECTOR STORE — lib/vector-store/                                             │
│  IVectorStore.search(queryVector, topK, threshold)                            │
│  LocalJsonVectorStore (JSON-backed in-memory)                                  │
└────────────────────────────┬─────────────────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  DATA LAYER — lib/data/                                                       │
│  ProcessedChunkRepository → chunks from data/processed/chunks.json             │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Key Parameters

| Parameter | Value | Location |
|-----------|-------|----------|
| topK | 5 (×3 for retrieval) | `retrieve.ts`, API route |
| threshold | 0.65 | `retrieve.ts` |
| contextMaxTokens | 2000 | `retrieve.ts`, `buildContextString` |
| embedding_version | Aligned across index & retrieval | `retrieve.ts`, `rebuild-index.ts` |

---

## Response Format

```json
{
  "answer": "<Urdu answer with markdown>",
  "citations": [
    {
      "type": "quran",
      "ref": "2:255",
      "arabic": "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ...",
      "urdu_translation": "اللہ کے سوا کوئی معبود نہیں..."
    },
    {
      "type": "hadith",
      "ref": "Sahih Bukhari 1:1",
      "arabic": "...",
      "urdu_translation": "..."
    }
  ]
}
```

---

## Phase Index

| Phase | Doc | Summary |
|-------|-----|---------|
| 1 | [PHASE1_PROJECT_SETUP.md](PHASE1_PROJECT_SETUP.md) | Next.js, TypeScript, Tailwind, ESLint |
| 2 | [PHASE2_SHADCN_SETUP.md](PHASE2_SHADCN_SETUP.md) | shadcn/ui components |
| 3 | [PHASE3_ARCHITECTURE.md](PHASE3_ARCHITECTURE.md) | Layered architecture design |
| 4 | [PHASE4_PREPROCESSING.md](PHASE4_PREPROCESSING.md) | Chunking, normalization, chunks.json |
| 5 | [PHASE5_RAG.md](PHASE5_RAG.md) | Embeddings, vector store, retrieval |
| 6 | [PHASE6_GROQ.md](PHASE6_GROQ.md) | ScholarAgent, Groq client, JSON validation |
