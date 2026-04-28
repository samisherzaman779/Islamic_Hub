#!/usr/bin/env node
/**
 * Ingest any collection defined in BOOK_CONFIG: npx tsx scripts/ingest/jafri/fetch-by-slug.ts <slug>
 * Example: npx tsx scripts/ingest/jafri/fetch-by-slug.ts al-amali-mufid
 */

import { runJafriIngest, type JafriCollectionSlug, BOOK_CONFIG } from "./shared";

const slug = process.argv[2]?.trim() as JafriCollectionSlug | undefined;

if (!slug || !(slug in BOOK_CONFIG)) {
  const keys = Object.keys(BOOK_CONFIG).sort().join(", ");
  console.error(`Usage: tsx scripts/ingest/jafri/fetch-by-slug.ts <slug>\nValid slugs: ${keys}`);
  process.exit(1);
}

runJafriIngest(slug).catch((err) => {
  console.error(err);
  process.exit(1);
});
