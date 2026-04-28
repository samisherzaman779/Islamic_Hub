import postgres from "postgres";

function postgresOptionsFromUrl(
  url: string
): {
  max: number;
  idle_timeout: number;
  connect_timeout: number;
  ssl: "require";
  prepare?: false;
} {
  const pooler = url.includes("pooler.supabase.com") || /:6543(\/|\?|$)/.test(url);
  return {
    max: 1,
    idle_timeout: 0,
    connect_timeout: 60,
    ssl: "require",
    ...(pooler ? { prepare: false as const } : {}),
  };
}

let authSql: ReturnType<typeof postgres> | null = null;

/** Shared pool for sign-in/registration. Returns null if DATABASE_URL is unset. */
export function getAuthSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!authSql) {
    authSql = postgres(url, postgresOptionsFromUrl(url));
  }
  return authSql;
}
