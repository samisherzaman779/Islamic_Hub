import path from "node:path";

/** Default filename next to extract script / ingest PDF paths */
export const TAREEKH_ORIGINAL_PDF_FILENAME = "Tareekh Ul Khulafa By Imam Suyuti.pdf";

/** Absolute path on server (API route). Override with TAREEKH_ORIGINAL_PDF_PATH=.env relative to cwd */
export function getTareekhOriginalPdfAbsolutePath(): string {
  const fromEnv = process.env.TAREEKH_ORIGINAL_PDF_PATH?.trim();
  if (fromEnv) return path.resolve(process.cwd(), fromEnv);
  return path.join(process.cwd(), "data", "islamic_history_book", TAREEKH_ORIGINAL_PDF_FILENAME);
}
