# Quran & Hadith Platform + AI Bot

Production-ready Quran & Hadith Exploration + Agent System built with Next.js, shadcn/ui, and Groq API.

## Architecture

```
User Query (Chat UI)
    → POST /api/chat { query }
    → Orchestrator (lib/agents/orchestrator.ts)
        → RetrievalAgent: RAG → topK chunks → buildContextString(2000 tokens)
        → ScholarAgent: Groq LLM → { answer, citations }
        → ExplanationAgent: (pass-through)
    → Response: { answer, citations }
```

## Folder Structure

```
app/
├── api/chat/route.ts      # Chat API
├── chat/page.tsx          # Chat UI (input, submit, citations)
├── quran/page.tsx
├── hadith/page.tsx
├── explore/page.tsx
└── layout.tsx

lib/
├── agents/                # Orchestrator, ScholarAgent, RetrievalAgent, ExplanationAgent
├── rag/                   # retrieveRelevantContext, buildContextString
├── embeddings/            # IEmbeddingService, MockEmbeddingService
├── vector-store/          # IVectorStore, LocalJsonVectorStore, buildIndex
├── data/                  # ProcessedChunkRepository (repository pattern)
└── groq/                  # chatCompletion (retry, timeout)

scripts/
├── preprocess/run.ts      # Preprocess raw JSON → chunks.json
└── rebuild-index.ts       # Rebuild vector index

types/
├── schema.ts
└── chat.ts
```

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Add GROQ_API_KEY from https://console.groq.com/keys
   ```

3. **Preprocess data (if you have raw JSON):**
   ```bash
   # Place quran.json, hadith.json in data/raw/
   npm run preprocess
   ```

4. **Rebuild vector index:**
   ```bash
   npm run rebuild-index
   ```

5. **Run dev server:**
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000/chat](http://localhost:3000/chat)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preprocess` | Preprocess raw data → chunks.json |
| `npm run rebuild-index` | Rebuild vector index |
| `npm run lint` | Run ESLint |

## Documentation

- [Architecture Overview](docs/ARCHITECTURE_OVERVIEW.md) — Data flow, parameters, response format
- [Phase 1 — Project Setup](docs/PHASE1_PROJECT_SETUP.md)
- [Phase 2 — shadcn/ui](docs/PHASE2_SHADCN_SETUP.md)
- [Phase 3 — Architecture](docs/PHASE3_ARCHITECTURE.md)
- [Phase 4 — Preprocessing](docs/PHASE4_PREPROCESSING.md)
- [Phase 5 — RAG](docs/PHASE5_RAG.md)
- [Phase 6 — Groq](docs/PHASE6_GROQ.md)
