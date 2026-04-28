#!/usr/bin/env node
/**
 * Ingest Al-Kāfī → data/raw/hadith-jafri/al-kafi.json
 *
 * Usage:
 *   npx tsx scripts/ingest/jafri/fetch-kafi.ts
 *   npx tsx scripts/ingest/jafri/fetch-kafi.ts --mode=api --from=1 --to=100 --max=50
 */

import { runJafriIngest } from "./shared";

runJafriIngest("al-kafi").catch((err) => {
  console.error(err);
  process.exit(1);
});
