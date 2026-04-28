#!/usr/bin/env node
/**
 * Ingest Al-Kāfī (Twelver Shia) — legacy entrypoint.
 *
 * Prefer: npx tsx scripts/ingest/jafri/fetch-kafi.ts
 *
 * Thaqalayn API: https://www.thaqalayn-api.net (see scripts/ingest/jafri/shared.ts)
 */

import { runJafriIngest } from "./jafri/shared";

runJafriIngest("al-kafi").catch((err) => {
  console.error(err);
  process.exit(1);
});
