#!/usr/bin/env node
/**
 * Ingest Tahdhīb al-Aḥkām → data/raw/hadith-jafri/tahdhib.json
 *
 * Requires matching entries in https://www.thaqalayn-api.net/api/v2/allbooks
 * or set BOOK_CONFIG.tahdhib.htmlBookPageIds in shared.ts for --mode=html.
 */

import { runJafriIngest } from "./shared";

runJafriIngest("tahdhib").catch((err) => {
  console.error(err);
  process.exit(1);
});
