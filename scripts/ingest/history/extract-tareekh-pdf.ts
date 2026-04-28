/**
 * Optional: extract per-page text from a local Tareekh Ul Khulafa PDF for drafting a manifest.
 * Place the PDF at DEFAULT_PDF (or set TAREEKH_PDF path). If the file is image-only, run OCR
 * in a separate tool and merge results — this script only uses pdf-parse.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import pdfParse from "pdf-parse";

const ROOT = process.cwd();
const DEFAULT_PDF = join(ROOT, "data", "islamic_history_book", "Tareekh Ul Khulafa By Imam Suyuti.pdf");
const OUT_DIR = join(ROOT, "data", "raw", "history", "extracted");
const OUT_JSON = join(OUT_DIR, "tareekh-pdf-extract.json");

function clean(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function main() {
  const path = process.env.TAREEKH_PDF || DEFAULT_PDF;
  let buf: Buffer;
  try {
    buf = await readFile(path);
  } catch {
    console.error(
      `No PDF at ${path}. Set TAREEKH_PDF to your file, or add it under data/islamic_history_book/`
    );
    process.exitCode = 1;
    return;
  }
  const data = await pdfParse(buf);
  const allText = data.text || "";
  const numpages = data.numpages || 0;
  const cleaned = clean(allText);
  const formSplit = allText.split(/\f/u);
  const perPage: { page: number; text: string }[] = [];
  if (numpages > 0 && cleaned.length === 0) {
    console.error(`
[tareekh-pdf] No selectable text found (${numpages} pages reported). Typical causes:
  - Scanned / image-only PDF (no text layer)
  - Protected PDF blocking extraction

This script uses pdf-parse only — it cannot OCR images.

Next steps:
  1. OCR the PDF (Adobe Acrobat, Tesseract, Google Vision, etc.), export plain text or searchable PDF.
  2. Save your transcript as e.g. data/raw/history/tareekh-full.txt in ingest format (see scripts/ingest/tareekh-ul-khulafa.ts header).
  3. npm run ingest:tareekh -- --input data/raw/history/tareekh-full.txt --out data/history/tareekh-ul-khulafa --write-index
`);
    process.exitCode = 1;
    return;
  }

  if (formSplit.length === numpages) {
    for (let i = 0; i < numpages; i++) {
      perPage.push({ page: i + 1, text: clean(formSplit[i] ?? "") });
    }
  } else {
    for (let p = 1; p <= numpages; p++) {
      perPage.push({ page: p, text: p === 1 ? clean(allText) : "" });
    }
  }
  await mkdir(OUT_DIR, { recursive: true });
  const out = {
    sourcePath: path,
    fileName: basename(path),
    numPages: numpages,
    extractedAt: new Date().toISOString(),
    fullText: cleaned,
    pages: perPage,
  };
  await writeFile(OUT_JSON, JSON.stringify(out, null, 2), "utf-8");
  console.log(`Wrote ${OUT_JSON} (${numpages} pages, ${out.fullText.length} chars)`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
