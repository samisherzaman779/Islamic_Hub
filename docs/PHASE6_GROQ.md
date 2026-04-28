# PHASE 6 — Groq API Integration

## Architecture

```
User Query
    → Chat API (app/api/chat/route.ts)
    → retrieveRelevantContext() → buildContextString()
    → runScholarAgent(query, context)
    → chatCompletion() [lib/groq/client.ts]
    → Groq API
    → ScholarResponse { answer, citations }
```

## Groq Client (lib/groq/)

- **Isolated** — All Groq logic in lib/groq/
- **chatCompletion(messages, options)** — System prompt, temperature, max_tokens
- **Retry** — 408, 429, 503, timeout → retry up to 2 times
- **Timeout** — 30s default, configurable

## ScholarAgent

- **Input:** query + context (from buildContextString)
- **System prompt:** Instructions for tafseer/hadith, Urdu + Arabic, religious fidelity
- **Output:** `{ answer: string, citations: ChatCitation[] }`

## Response Format

```json
{
  "answer": "Urdu answer...",
  "citations": [
    { "type": "quran", "ref": "Surah Al-Fatiha:1-3", "ayahs": [1, 2, 3], "text": "..." },
    { "type": "hadith", "ref": "Bukhari 1:1", "text": "..." }
  ]
}
```

## Safety

- Never generate outside context — if no context, return "Relevant reference not found in database."
- No personal fatwas
- Religious fidelity maintained

## Setup

1. Copy `.env.example` to `.env`
2. Add `GROQ_API_KEY` from https://console.groq.com/keys
3. Run `npm run preprocess` and `npm run rebuild-index` if needed
