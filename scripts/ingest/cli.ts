#!/usr/bin/env node
/**
 * Unified Data Ingestion CLI
 *
 * Single entry point for ingesting Quran/Hadith from URL, PDF, CSV, or DOCX.
 *
 * Usage:
 *   npm run ingest -- --format=url --source=https://...
 *   npm run ingest -- --format=pdf --source=./quran.pdf
 *   npm run ingest -- --format=csv --source=./quran.csv
 *   npm run ingest -- --format=docx --source=./quran.docx
 *
 * Options:
 *   --format=url|pdf|csv|docx   (required)
 *   --source=<path|url>         (required)
 *   --type=quran|hadith         (optional, default: quran)
 *   --output=<path>             (optional, default: data/raw/quran.json or hadith.json)
 */

import { resolve } from "node:path";

const ROOT = process.cwd();

function parseArgs(): { format: string; source: string; type: string; output?: string } {
  const args = process.argv.slice(2);
  const formatArg = args.find((a) => a.startsWith("--format="));
  const sourceArg = args.find((a) => a.startsWith("--source="));
  const typeArg = args.find((a) => a.startsWith("--type="));
  const outputArg = args.find((a) => a.startsWith("--output="));

  const format = formatArg?.split("=")[1] ?? "";
  const source = sourceArg?.split("=")[1] ?? "";
  const type = typeArg?.split("=")[1] ?? "quran";
  const output = outputArg?.split("=")[1];

  return { format, source, type, output };
}

async function main(): Promise<void> {
  const { format, source, type, output } = parseArgs();

  if (!format || !source) {
    console.error("Usage: npm run ingest -- --format=<url|pdf|csv|docx> --source=<path|url> [--type=quran|hadith] [--output=<path>]");
    console.error("");
    console.error("Examples:");
    console.error("  npm run ingest -- --format=url --source=https://cdn.jsdelivr.net/npm/quran-json@3.1.2/dist/urdu/maududi.json");
    console.error("  npm run ingest -- --format=pdf --source=./quran.pdf");
    console.error("  npm run ingest -- --format=csv --source=./quran.csv");
    console.error("  npm run ingest -- --format=docx --source=./quran.docx");
    process.exit(1);
  }

  const validFormats = ["url", "pdf", "csv", "docx"];
  if (!validFormats.includes(format)) {
    console.error(`Invalid format: ${format}. Must be one of: ${validFormats.join(", ")}`);
    process.exit(1);
  }

  const extraArgs: string[] = [];
  if (type) extraArgs.push(`--type=${type}`);
  if (output) extraArgs.push(`--output=${resolve(ROOT, output)}`);

  const scriptMap: Record<string, string> = {
    url: "from-url",
    pdf: "from-pdf",
    csv: "from-csv",
    docx: "from-docx",
  };

  const script = scriptMap[format];
  const scriptPath = resolve(ROOT, "scripts", "ingest", `${script}.ts`);

  // Build argv for the child script: [source, ...extraArgs]
  const childArgs = [source, ...extraArgs];
  process.argv = [process.argv[0], scriptPath, ...childArgs];

  if (format === "url") {
    await import("./from-url");
  } else if (format === "csv") {
    await import("./from-csv");
  } else if (format === "pdf") {
    await import("./from-pdf");
  } else if (format === "docx") {
    await import("./from-docx");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
