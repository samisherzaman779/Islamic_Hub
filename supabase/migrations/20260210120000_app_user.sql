-- Per-user credentials (Auth.js + JWT). Apply to the same DATABASE_URL as RAG (or any Postgres for dev).

create table if not exists public.app_user (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  name text,
  created_at timestamptz not null default now()
);

create unique index if not exists app_user_email_lower_idx on public.app_user (lower(email));

comment on table public.app_user is 'Local email/password users for the web app; email stored lowercased.';
