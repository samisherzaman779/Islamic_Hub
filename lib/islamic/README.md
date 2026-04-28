# Islamic honorifics (Salawat)

- **`SALAWAT`**: Unicode `\uFDFA` (ﷺ) — use after the name of Prophet Muhammad ﷺ in English UI.
- **`MUHAMMAD_EN`**, **`PROPHET_MUHAMMAD_EN`**, **`MUHAMMAD_AR`**: ready-made display strings.
- **`formatGraphNodeDisplayName()`**: use wherever a **knowledge-graph** node name is shown (`prophet-muhammad` and phrases like “bint Muhammad”).
- **`honorProphetMuhammadInEnglish()`** / **`honorProphetMuhammadInArabicScript()`**: lower-level helpers for English-only or Arabic-script-only text.
- **`honorProphetMuhammadFull()`**: preferred for mixed UI (runs English rules, then `محمد`); use for biographies, metadata, and dynamic JSON-driven copy.

When adding UI copy, prefer importing from `@/lib/islamic/salawat` instead of typing `Muhammad` alone.

**Note:** Quranic translation datasets and hadith raw text are usually left as published; honorifics are applied in app-authored strings and graph display layers.
