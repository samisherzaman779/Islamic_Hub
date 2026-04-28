# Raw data input for preprocessing

Place your extracted JSON files here:

- `quran.json` — Array of `{ surah, ayah, arabic, urdu_translation, tafseer? }`
- `hadith.json` — Array of `{ collection, book, hadith_number, arabic, urdu_translation, reference }`

These are produced by your PDF extraction pipeline. The preprocessing script reads from here and outputs to `data/processed/chunks.json`.
