-- OTP storage for the WhatsApp-OTP login flow.
--
-- Run this ONCE in the Supabase SQL Editor for project gtyxjbpbsvzdqfiamnvh
-- before the OTP login feature can work. The website API server inserts and
-- reads from this table using the service-role key. Customers must NEVER be
-- able to read or write it — RLS is enabled with no policies, which blocks
-- the anon/authed roles by default.

create extension if not exists pgcrypto;

create table if not exists public.otp_codes (
  id          uuid primary key default gen_random_uuid(),
  phone       text not null,            -- E.164, always with leading "+"
  code_hash   text not null,            -- sha256(code + server pepper) hex
  expires_at  timestamptz not null,
  attempts    int not null default 0,
  consumed_at timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists otp_codes_phone_recent_idx
  on public.otp_codes (phone, created_at desc);

create index if not exists otp_codes_active_lookup_idx
  on public.otp_codes (phone, consumed_at, expires_at);

alter table public.otp_codes enable row level security;
-- Intentionally NO policies — only the service-role key can touch this table.

-- Optional housekeeping: a periodic cleanup of expired/consumed codes
-- can be added later via pg_cron. The website only ever reads recent rows
-- so the table stays small in practice.
