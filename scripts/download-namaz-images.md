# Namaz visual images (Hanafī & Jaʿfarī)

Extensions are **not shared** — each fiqh JSON lists the exact filename (including extension) that must exist on disk:

| Fiqh | Data file | Folder | Format |
|------|-----------|--------|--------|
| Hanafī | `data/ibadat/namaz-visual.json` | `public/images/namaz/hanafi/` | **`.jfif`** (e.g. `takbeer.jfif`, `qiyam.jfif`) |
| Jaʿfarī | `data/ibadat/namaz-visual-jafari.json` | `public/images/namaz/jafari/` | **`.png`** (e.g. `takbeer.png`, `qunut.png`) |

**Tashahhud** steps use the same file as jalsa: `sitting` + correct extension per fiqh (`sitting.jfif` / `sitting.png`).

## Automated download (Pinterest — may be blocked)

The script saves **Hanafī** assets as **`.jfif`** and **Jaʿfarī** as **`.png`**:

```bash
npm run download:namaz-images
npm run download:namaz-images:jafari
```

Or: `node scripts/download-namaz-images.mjs --fiqh=hanafi` / `--fiqh=jafari`

If extraction fails, download manually and use the names from the JSON `image` fields.
