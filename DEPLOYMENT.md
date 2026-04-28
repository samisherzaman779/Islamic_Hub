# Deployment guide — Qur’an + Hadith platform (Vercel)

**Roman Urdu:** Ye file local setup se le kar Vercel production deploy tak ke **commands** aur **zaroori settings** cover karti hai. Pehle repo Git par push karein, phir Vercel se connect karein.

---

## 1. Pehle yeh samajh lein

| Cheez | Detail |
|--------|--------|
| **Framework** | Next.js 15 (`npm run build` / `next start`) |
| **AI chat** | Groq API — `GROQ_API_KEY` zaroori |
| **RAG / search** | Default: **local** JSON index `data/processed/vector-index.json` (repo mein hona chahiye jab `VECTOR_STORE=local`). Alternative: **Pinecone** |
| **Heavy scripts** | `preprocess`, `rebuild-index`, `ingest:*` — ye **local / CI** par chalate hain; production build sirf Next.js app bundle karta hai |

---

## 2. Local machine — pehli dafa

```bash
# Dependencies
npm install

# Environment (secrets copy karein)
copy .env.example .env
# Linux/macOS: cp .env.example .env
```

`.env` mein kam az kam:

```env
GROQ_API_KEY=your-groq-api-key
VECTOR_STORE=local
```

Agar index abhi generate nahi:

```bash
npm run preprocess
npm run rebuild-index
```

Phir verify:

```bash
npm run build
npm run start
```

Browser: `http://localhost:3000`

---

## 3. Git repository (Vercel ke liye zaroori)

Agar abhi git init nahi:

```bash
git init
git add .
git commit -m "Initial commit"
```

GitHub/GitLab par empty repo banayein, phir:

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git branch -M main
git push -u origin main
```

**Note:** `.env` gitignore mein hai — secrets push **nahi** honge; Vercel dashboard par alag set karenge.

---

## 4. Vercel par environment variables

Vercel project → **Settings** → **Environment Variables** — har variable ke liye Production / Preview / Development jahan chahiye select karein.

| Variable | Zaroorat | Example / note |
|----------|----------|----------------|
| `GROQ_API_KEY` | **Ha** (chat) | Groq console se |
| `VECTOR_STORE` | Recommended | `local` — agar `data/processed/vector-index.json` repo ke sath deploy ho |
| `PINECONE_API_KEY` | Optional | Sirf jab Pinecone use ho |
| `PINECONE_INDEX` | Optional | Pinecone index name |
| `PINECONE_NAMESPACE` | Optional | Default project ke mutabiq |

**Local RAG on Vercel:** `vector-index.json` (aur jo bhi preprocess output app read karti ho) **repository mein committed** hona chahiye, warna production par search khali / error ho sakta hai. File bohot bari ho to Pinecone consider karein (`VECTOR_STORE` unset + Pinecone keys + index populated locally pehle).

---

## 5. Vercel deploy — dashboard (recommended)

1. [vercel.com](https://vercel.com) login → **Add New** → **Project**
2. Git provider se repo **import** karein
3. **Framework Preset:** Next.js (auto-detect)
4. **Build Command:** `npm run build` (default)
5. **Output:** Next.js default (`.next`)
6. **Install Command:** `npm install` (default)
7. Section 4 wale **env vars** add karein
8. **Deploy**

Pehli build ke baad URL mil jayegi (`*.vercel.app`).

---

## 6. Vercel CLI (optional)

```bash
npm i -g vercel
cd /path/to/Qur'an+Hadees_Platform_+_AI-Bot
vercel login
vercel              # preview
vercel --prod       # production
```

CLI pehli dafa project link karega; env vars dashboard se sync ho sakte hain ya `vercel env pull` / dashboard use karein.

---

## 7. Node.js version (agar build fail ho)

Vercel **Settings → General → Node.js Version** — Next 15 ke liye **20.x** ya **22.x** theek hai.

Ya repo root par `.nvmrc`:

```
20
```

---

## 8. Useful npm scripts (reference)

| Script | Kaam |
|--------|------|
| `npm run dev` | Local development |
| `npm run build` | Production build (Vercel yahi use karta hai) |
| `npm run start` | Build ke baad local production server |
| `npm run lint` | ESLint |
| `npm run preprocess` | Raw data → processed (local) |
| `npm run rebuild-index` | Embeddings / vector index (local; time + CPU) |
| `npm run ingest:jafri:all` | Jafari raw JSON (Thaqalayn; terms of use dekhain) |

Deploy se **pehle** data pipeline chala kar commit karna behtar hai taake production par RAG ka data maujood ho.

---

## 9. Thaqalayn / data ethics

Jafari ingest scripts Thaqalayn sources use karti hain — unke **terms of use** aur attribution requirements follow karein; data research / educational use ke liye project mein jo notice hai woh maintain karein.

---

## 10. Deploy ke baad checklist

- [ ] Site load ho rahi hai
- [ ] Chat / AI feature test — `GROQ_API_KEY` production mein set
- [ ] Agar RAG use ho raha ho — koi sample query se verify (index missing ho to silently weak results aa sakte hain)
- [ ] Custom domain (optional): Vercel → Domains

---

## 11. Common issues

| Masla | Hal |
|-------|-----|
| Build pass, chat “API error” | `GROQ_API_KEY` Production env mein check karein |
| Search bekaar / empty | `vector-index.json` deploy bundle mein hai ya nahi; Pinecone switch socho |
| `ChunkLoadError` dev par | `next.config` mein dev `chunkLoadTimeout` already hai — production alag hota hai |
| Repo mein `'` naam | Vercel path issue nahi karta; local Windows terminal mein path quoting ka khayal rakhein |

---

**Short summary:** `npm install` → `.env` → `npm run preprocess && npm run rebuild-index` (agar zaroorat ho) → `npm run build` test → Git push → Vercel import → **GROQ_API_KEY** + **`VECTOR_STORE=local`** (agar local index committed) → Deploy.
