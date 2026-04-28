#!/usr/bin/env node
/**
 * Ingest Al-Istibsār → data/raw/hadith-jafri/istibsar.json
 *
 * Requires matching entries in https://www.thaqalayn-api.net/api/v2/allbooks
 * or set BOOK_CONFIG.istibsar.htmlBookPageIds in shared.ts for --mode=html.
 */

import { runJafriIngest } from "./shared";

runJafriIngest("istibsar").catch((err) => {
  console.error(err);
  process.exit(1);
});
