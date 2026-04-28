# PHASE 1 — Project Setup

## Stack

- **Next.js 15** — App Router only
- **TypeScript** — Strict mode
- **Tailwind CSS** — Utility-first styling
- **ESLint** — Next.js + TypeScript configs
- **PostCSS** — Tailwind + Autoprefixer

## Folder Structure

```
app/
├── api/chat/route.ts
├── chat/page.tsx
├── quran/page.tsx
├── hadith/page.tsx
├── explore/page.tsx
├── globals.css
├── layout.tsx
└── page.tsx
```

## Scripts

| Command | Description |
|--------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run preprocess` | Preprocess raw data → chunks.json |
| `npm run rebuild-index` | Rebuild vector index |
