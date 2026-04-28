#!/usr/bin/env node
/**
 * Ingest Man Lā Yahḍuruh al-Faqīh → data/raw/hadith-jafri/al-faqih.json
 * API bookIds: Man-La-Yahduruh-al-Faqih-Volume-{1..4}-Saduq (volume 5 optional; capped at 4).
 */

import { runJafriIngest } from "./shared";

runJafriIngest("al-faqih").catch((err) => {
  console.error(err);
  process.exit(1);
});
