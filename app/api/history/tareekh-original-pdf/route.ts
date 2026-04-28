import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getTareekhOriginalPdfAbsolutePath } from "@/lib/history/tareekh-original-pdf";

export const runtime = "nodejs";

/**
 * Streams the original scanned/text PDF for in-app viewing (same file as ingest:history:pdf).
 */
export async function GET() {
  const abs = getTareekhOriginalPdfAbsolutePath();
  try {
    const buf = await readFile(abs);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="tareekh-ul-khulafa-original.pdf"',
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "PDF not found on server. Place the book under data/islamic_history_book/ or set TAREEKH_ORIGINAL_PDF_PATH." },
      { status: 404 }
    );
  }
}
