import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const TIMING_DIR = join(process.cwd(), "data", "quran", "timing");

/**
 * GET /api/quran/timing/bismillah
 * GET /api/quran/timing/002255
 * Serves word timing JSON. Returns 404 when file not found.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const pathSegments = (await params).path;
  if (!pathSegments || pathSegments.length === 0) {
    return NextResponse.json({ error: "Missing path" }, { status: 400 });
  }

  const fileId = pathSegments.join("/");
  if (!/^[a-z0-9]+$/i.test(fileId)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const filePath = join(TIMING_DIR, `${fileId}.json`);

  try {
    const content = await readFile(filePath, "utf-8");
    const data = JSON.parse(content);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
