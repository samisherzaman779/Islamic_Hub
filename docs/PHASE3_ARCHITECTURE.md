# PHASE 3 — System Architecture Design

Clean architecture with clear layer separation. **No business logic implemented yet.**

---

## Layer Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  UI LAYER (app/)                                                 │
│  /quran, /hadith, /explore, /chat                                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  API LAYER (app/api/chat/)                                       │
│  Receives requests, delegates to orchestrator                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│  AGENT ORCHESTRATION LAYER (lib/agents/)                         │
│  Coordinates: RetrievalAgent → ScholarAgent → ExplanationAgent   │
└──────────────┬──────────────────────────────┬───────────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────┐    ┌─────────────────────────────────┐
│  RAG LAYER (lib/rag/)    │    │  GROQ LAYER (lib/groq/)          │
│  Retrieval, filters      │    │  LLM inference, chatCompletion   │
└──────────────┬───────────┘    └───────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────────┐
│  EMBEDDINGS LAYER (lib/embeddings/)                               │
│  Text → vector for similarity search                              │
└────────────────────────────┬─────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  DATA LAYER (lib/data/)                                           │
│  Structured JSON access (Quran, Hadith from Phase 4)               │
└──────────────────────────────────────────────────────────────────┘
```

---

## Layer Responsibilities

### 1. UI Layer — `app/`

| Route | Responsibility |
|-------|----------------|
| `/quran` | Renders Surah list, Ayah viewer, Urdu translation |
| `/hadith` | Renders collection list, Hadith viewer |
| `/explore` | Search UI using Command component |
| `/chat` | AI Agent interface, streaming, citation cards |

**Handles:** UI rendering only. No retrieval, no LLM calls.

---

### 2. API Layer — `app/api/chat/`

| File | Responsibility |
|------|----------------|
| `route.ts` | POST handler: receives user message, calls agent orchestrator, returns `{ answer, citations }` |

**Handles:** HTTP request/response. Delegates all logic to `lib/agents`.

---

### 3. Agent Orchestration Layer — `lib/agents/`

| File | Responsibility |
|------|----------------|
| `index.ts` | `runIslamicKnowledgeAgent(query, filters)` — main orchestrator |
| `retrieval-agent.ts` | Invokes RAG layer for context |
| `scholar-agent.ts` | Invokes Groq layer for LLM completion |
| `explanation-agent.ts` | Optional Urdu simplification |

**Handles:** Flow orchestration. No direct retrieval or LLM logic — delegates to RAG and Groq.

**Flow:** User Query → RetrievalAgent → ScholarAgent → (Optional) ExplanationAgent → Structured response

---

### 4. RAG Layer — `lib/rag/`

| Responsibility |
|-----------------|
| `retrieveRelevantContext(query, filters)` |
| Quran-only filter |
| Hadith-only filter |
| Urdu filter support |
| Uses embeddings + vector storage (FAISS/Supabase/Pinecone) |

**Handles:** Retrieval. Consumes embeddings layer and data layer.

---

### 5. Embeddings Layer — `lib/embeddings/`

| Responsibility |
|-----------------|
| Text → vector embedding |
| Used for indexing (Phase 4 pipeline) and query embedding (RAG) |

**Handles:** Embedding generation only.

---

### 6. Groq Integration Layer — `lib/groq/`

| File | Responsibility |
|------|----------------|
| `client.ts` | `chatCompletion(messages, options)` |
| System prompt injection |
| Temperature, max_tokens control |

**Handles:** All Groq API communication. Used by ScholarAgent.

---

### 7. Data Layer — `lib/data/`

| Responsibility |
|-----------------|
| Access to preprocessed JSON (Quran, Hadith) |
| Consumed by RAG indexing and embeddings pipeline |

**Handles:** Data access. No retrieval logic.

---

### 8. Types — `types/`

| Responsibility |
|-----------------|
| Shared interfaces: `QuranChunk`, `HadithChunk`, `RetrievalFilters`, `ChatResponse`, `Citation` |

---

## Folder Structure (Phase 3)

```
Qur'an+Hadees_Platform_+_AI-Bot/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.ts          # Chat API endpoint
│   ├── chat/
│   │   └── page.tsx              # AI Agent UI
│   ├── explore/
│   │   └── page.tsx              # Search UI
│   ├── hadith/
│   │   └── page.tsx              # Hadith viewer
│   ├── quran/
│   │   └── page.tsx              # Quran viewer
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── agents/
│   │   ├── index.ts              # Orchestrator
│   │   ├── retrieval-agent.ts
│   │   ├── scholar-agent.ts
│   │   └── explanation-agent.ts
│   ├── rag/
│   │   └── index.ts              # retrieveRelevantContext
│   ├── embeddings/
│   │   └── index.ts              # Embedding service
│   ├── data/
│   │   └── index.ts              # JSON data access
│   ├── groq/
│   │   ├── index.ts
│   │   └── client.ts             # chatCompletion
│   └── utils.ts
├── types/
│   └── index.ts                  # Shared types
├── components/
│   └── ui/
│   └── ...
└── docs/
    └── PHASE3_ARCHITECTURE.md
```

---

## Data Flow Summary

| Layer | Handles |
|-------|---------|
| **Retrieval** | RAG layer (`lib/rag/`) |
| **Orchestration** | Agents layer (`lib/agents/`) |
| **Groq communication** | Groq layer (`lib/groq/`) |
| **UI rendering** | App routes (`app/quran`, `app/hadith`, `app/explore`, `app/chat`) |

---

## Implementation Phases

| Phase | Layer | Deliverable |
|-------|-------|-------------|
| 4 | Data | Preprocessing pipeline, JSON output |
| 5 | Embeddings + RAG | Embedding service, vector storage, `retrieveRelevantContext` |
| 6 | Groq + API | `chatCompletion`, `app/api/chat/route.ts` |
| 7 | Agents | `runIslamicKnowledgeAgent`, agent modules |
| 8 | UI | Full pages for quran, hadith, explore, chat |
