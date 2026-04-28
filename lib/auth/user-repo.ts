import bcrypt from "bcryptjs";
import { getAuthSql } from "./db";

const SALT_ROUNDS = 12;

export type AppUserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hasAuthDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

/** Used by register API and health checks. */
export async function createUser(
  email: string,
  password: string,
  name?: string | null
): Promise<{ ok: true; id: string } | { ok: false; error: "duplicate" | "db_unavailable" }> {
  const sql = getAuthSql();
  if (!sql) return { ok: false, error: "db_unavailable" };

  const e = normalizeEmail(email);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const nameTrimmed = name?.trim() || null;
  try {
    const rows = await sql<
      { id: string }[]
    >`insert into public.app_user (email, password_hash, name) values (${e}, ${passwordHash}, ${nameTrimmed}) returning id`;
    const first = rows[0];
    if (!first) return { ok: false, error: "db_unavailable" };
    return { ok: true, id: first.id };
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String((err as { code: unknown }).code) : "";
    if (code === "23505") return { ok: false, error: "duplicate" };
    throw err;
  }
}

/** Credentials authorize — no bcrypt import in auth config edge; this runs on API only. */
export async function findUserByCredentials(
  email: string,
  password: string
): Promise<AppUserRow | null> {
  const sql = getAuthSql();
  if (!sql) return null;

  const e = normalizeEmail(email);
  const rows = await sql<AppUserRow[]>`select id, email, password_hash, name from public.app_user where lower(email) = ${e} limit 1`;
  const user = rows[0];
  if (!user) return null;
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return null;
  return user;
}
