#!/usr/bin/env node
/**
 * Thaqalayn-backed Jafari JSON has English + Arabic but no Urdu in the API.
 * This script fills urdu_translation by translating english (or english_translation) via Groq.
 *
 * Requires: GROQ_API_KEY in environment or .env at project root.
 *
 * Usage:
 *   npx tsx scripts/preprocess/fill-jafri-urdu-from-english.ts
 *   npx tsx scripts/preprocess/fill-jafri-urdu-from-english.ts --file=al-faqih.json
 *   npx tsx scripts/preprocess/fill-jafri-urdu-from-english.ts --max=50
 *   npx tsx scripts/preprocess/fill-jafri-urdu-from-english.ts --delay-ms=400
 *   npx tsx scripts/preprocess/fill-jafri-urdu-from-english.ts --model=llama-3.1-8b-instant
 *
 * Flags must use double-dash: --max=20 (not max=20). Default translate model: GROQ_TRANSLATE_MODEL or llama-3.1-8b-instant (lower TPD than 70b).
 *
 * Then: npm run preprocess && npm run rebuild-index
 */

import { readFile, writeFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { translateHadithEnglishToUrdu } from "@/lib/translate/jafri-en-to-ur";

const ROOT = process.cwd();
const JAFRI_DIR = join(ROOT, "data", "raw", "hadith-jafri");

function needsUrdu(h: Record<string, unknown>): boolean {
  const u = String(h.urdu_translation ?? h.urdu ?? "").trim();
  const missingOrPlaceholder =
    !u ||
    u === "[Urdu translation not available]" ||
    /\[Urdu translation not available\]/i.test(u);
  if (!missingOrPlaceholder) return false;
  const eng = String(h.english ?? h.english_translation ?? "").trim();
  return Boolean(eng);
}

function getEnglish(h: Record<string, unknown>): string {
  return String(h.english ?? h.english_translation ?? "").trim();
}

async function loadEnvFile(): Promise<void> {
  try {
    const raw = await readFile(join(ROOT, ".env"), "utf-8");
    for (const line of raw.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i === -1) continue;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      if (!process.env[k]) process.env[k] = v;
    }
  } catch {
    /* no .env */
  }
}

function parseArgs(): {
  file?: string;
  max: number | null;
  delayMs: number;
  model?: string;
} {
  const flagArgs = process.argv.slice(2).filter((a) => a.startsWith("--"));
  const get = (key: string) => {
    const prefix = `--${key}=`;
    const hit = flagArgs.find((a) => a.startsWith(prefix));
    return hit ? hit.slice(prefix.length) : undefined;
  };
  const maxRaw = get("max");
  const maxParsed =
    maxRaw != null && maxRaw !== "" ? parseInt(maxRaw, 10) : Number.NaN;
  const max = Number.isFinite(maxParsed) ? maxParsed : null;
  const delayMs = Math.max(0, parseInt(get("delay-ms") ?? "400", 10) || 400);
  const file = get("file")?.trim() || undefined;
  const model = get("model")?.trim() || undefined;
  return { file, max, delayMs, model };
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function isGroqRateLimitError(e: unknown): boolean {
  const status = (e as { status?: number }).status;
  if (status === 429) return true;
  const msg = errorMessage(e);
  return (
    /\b429\b/.test(msg) ||
    /rate_limit/i.test(msg) ||
    /rate limit reached/i.test(msg)
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function main(): Promise<void> {
  await loadEnvFile();
  if (!process.env.GROQ_API_KEY) {
    console.error("GROQ_API_KEY is required (set in .env or environment).");
    process.exit(1);
  }

  console.log(
    "[fill-jafri-urdu] Thaqalayn exports Arabic + English only. Urdu here is model-translated from English (review sensitive use cases).\n"
  );

  const { file, max, delayMs, model } = parseArgs();
  if (model) {
    process.env.GROQ_TRANSLATE_MODEL = model;
  }
  const modelLabel =
    model?.trim() ||
    process.env.GROQ_TRANSLATE_MODEL?.trim() ||
    "llama-3.1-8b-instant";
  console.log(`[fill-jafri-urdu] Groq model: ${modelLabel}\n`);

  let names: string[];
  if (file) {
    names = [file];
  } else {
    const entries = await readdir(JAFRI_DIR, { withFileTypes: true });
    names = entries
      .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".json"))
      .map((e) => e.name)
      .sort();
  }

  let totalDone = 0;
  let totalSkipped = 0;
  let count = 0;

  for (const name of names) {
    const path = join(JAFRI_DIR, name);
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(path, "utf-8"));
    } catch (e) {
      console.warn(`[skip] ${name}:`, (e as Error).message);
      continue;
    }
    const arr = Array.isArray(raw) ? raw : [];
    if (arr.length === 0) {
      console.log(`[empty] ${name}`);
      continue;
    }

    let changed = false;
    for (let i = 0; i < arr.length; i++) {
      const h = arr[i] as Record<string, unknown>;
      const sect = h.sect === "jafri" ? "jafri" : "sunni";
      if (sect !== "jafri") {
        totalSkipped++;
        continue;
      }
      if (!needsUrdu(h)) {
        totalSkipped++;
        continue;
      }

      const eng = getEnglish(h);
      if (!eng) continue;

      try {
        const ur = await translateHadithEnglishToUrdu(eng, model ? { model } : undefined);
        if (ur) {
          h.urdu_translation = ur;
          changed = true;
          totalDone++;
          count++;
          console.log(`[ok] ${name} #${i + 1} (${h.hadith_number ?? i + 1})`);
          if (max != null && count >= max) {
            await writeFile(path, JSON.stringify(arr, null, 2), "utf-8");
            console.log(`[max] Stopped after ${max} translations.`);
            process.exit(0);
          }
        }
      } catch (e) {
        const msg = errorMessage(e);
        if (isGroqRateLimitError(e)) {
          console.warn(`[err] ${name} #${i + 1}:`, msg);
          if (changed) {
            await writeFile(path, JSON.stringify(arr, null, 2), "utf-8");
            console.log(`[write] ${name} (before exit)`);
          }
          console.error(
            "\n[rate-limit] Groq returned 429 / daily or burst token limit. Progress for this file was saved if anything changed.\n" +
              "  Wait until the quota resets (often next UTC day for TPD), upgrade tier at https://console.groq.com/settings/billing ,\n" +
              "  or use a smaller model: --model=llama-3.1-8b-instant or set GROQ_TRANSLATE_MODEL in .env\n"
          );
          process.exit(0);
        }
        console.warn(`[err] ${name} #${i + 1}:`, msg);
      }
      await sleep(delayMs);
    }

    if (changed) {
      await writeFile(path, JSON.stringify(arr, null, 2), "utf-8");
      console.log(`[write] ${name}`);
    }
  }

  console.log(`\nDone. Translated: ${totalDone}, skipped: ${totalSkipped}`);
  console.log("Next: npm run preprocess && npm run rebuild-index");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
