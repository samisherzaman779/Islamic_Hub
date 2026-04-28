import { NextResponse, type NextRequest } from "next/server";
import fs from "fs";
import path from "path";

import { normalizeFiqhParam } from "@/lib/ibadat/fiqh";

const VALID_TYPES = ["namaz", "namaz-visual", "kalmas", "duas", "ayats"] as const;

function resolveIbadatFile(
  type: (typeof VALID_TYPES)[number],
  fiqh: ReturnType<typeof normalizeFiqhParam>
): string {
  const dataDir = path.join(process.cwd(), "data", "ibadat");

  if (type === "namaz") {
    return path.join(dataDir, `namaz-${fiqh}.json`);
  }

  if (type === "namaz-visual") {
    const variant = path.join(dataDir, `namaz-visual-${fiqh}.json`);
    if (fs.existsSync(variant)) {
      return variant;
    }
    return path.join(dataDir, "namaz-visual.json");
  }

  return path.join(dataDir, `${type}.json`);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ type: string }> }
) {
  const { type } = await params;
  if (!VALID_TYPES.includes(type as (typeof VALID_TYPES)[number])) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const fiqh = normalizeFiqhParam(req.nextUrl.searchParams.get("fiqh"));
  const filePath = resolveIbadatFile(
    type as (typeof VALID_TYPES)[number],
    fiqh
  );

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[API] /api/ibadat/[type]:", filePath, err);
    return NextResponse.json(
      { error: "Failed to load ibadat data" },
      { status: 500 }
    );
  }
}
