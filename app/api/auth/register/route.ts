import { NextResponse } from "next/server";
import { createUser, hasAuthDatabase } from "@/lib/auth/user-repo";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!hasAuthDatabase()) {
    return NextResponse.json(
      { error: "Server is not configured for accounts (set DATABASE_URL and run app_user migration)." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const o = body as Record<string, unknown>;
  const email = typeof o.email === "string" ? o.email : "";
  const password = typeof o.password === "string" ? o.password : "";
  const name = typeof o.name === "string" ? o.name.trim() : undefined;

  if (!emailRe.test(email.trim())) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }
  if (password.length > 200) {
    return NextResponse.json({ error: "Password is too long" }, { status: 400 });
  }

  const result = await createUser(email, password, name || null);
  if (!result.ok) {
    if (result.error === "duplicate") {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Could not create account" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}
