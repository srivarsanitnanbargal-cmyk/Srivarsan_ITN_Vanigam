-- =============================================================================
-- IT Nanbargal — certificate verification
--
-- Apply with:  psql "$SUPABASE_DB_URL" -f supabase/schema.sql
-- or paste into the Supabase SQL editor. It is idempotent.
--
-- The application connects with the ANON key only. It never holds the service
-- role key, so a compromised deployment cannot read revoked rows, write
-- certificates, or read the rate-limit table. Row Level Security below is what
-- enforces that, not application code.
-- =============================================================================

-- ---------------------------------------------------------------- certificates
create table if not exists public.certificates (
  id           uuid primary key default gen_random_uuid(),
  number       text not null,
  holder_name  text not null,
  programme    text not null,
  duration     text not null,
  issued_on    date not null,
  revoked      boolean not null default false,
  created_at   timestamptz not null default now(),

  -- Lookups are case-insensitive and forgiving of how someone transcribes a
  -- number off a paper certificate: "itn 2026 0148", "ITN—2026—0148" and
  -- "ITN-2026-0148" all reduce to the same key. Generated and stored so the
  -- query is an index probe on equality rather than a function call per row.
  --
  -- The spec's `create index on certificates (number)` is deliberately absent:
  -- a unique constraint already creates an index, and a btree on `number` could
  -- not have served the case-insensitive lookup the spec also asks for.
  number_key   text generated always as (
                 upper(regexp_replace(number, '[^A-Za-z0-9]', '', 'g'))
               ) stored,

  constraint certificates_number_unique     unique (number),
  constraint certificates_number_key_unique unique (number_key),
  constraint certificates_number_not_blank  check (length(btrim(number)) > 0)
);

alter table public.certificates enable row level security;

-- Public read, non-revoked rows only. A revoked certificate is therefore
-- indistinguishable from one that never existed, which is what §8 asks for —
-- and it is enforced by the database, not by remembering a WHERE clause.
drop policy if exists "public reads non-revoked certificates" on public.certificates;
create policy "public reads non-revoked certificates"
  on public.certificates
  for select
  to anon, authenticated
  using (revoked = false);

-- No insert/update/delete policies exist, so with RLS on, all three are denied
-- to anon and authenticated. Issuing happens through the service role.

-- ------------------------------------------------------------- rate limiting
-- The endpoint is publicly reachable, so it needs a limit that actually holds.
-- An in-process counter does not: Vercel functions do not share memory between
-- instances, so a per-instance map is decorative. This table is the shared
-- counter.
--
-- Only a salted SHA-256 of the caller's IP is stored. Raw addresses are
-- personal data under the DPDP Act and we gain nothing by keeping them.
create table if not exists public.verify_attempts (
  ip_hash      text        not null,
  window_start timestamptz not null,
  count        integer     not null default 1,
  primary key (ip_hash, window_start)
);

alter table public.verify_attempts enable row level security;
-- Intentionally no policies: unreachable except through the function below.

create or replace function public.check_verify_rate_limit(
  p_ip_hash        text,
  p_limit          integer default 20,
  p_window_seconds integer default 300
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_window timestamptz;
  v_count  integer;
begin
  if p_ip_hash is null or length(p_ip_hash) <> 64 then
    raise exception 'invalid ip hash';
  end if;

  -- Fixed windows, aligned to the epoch so every instance agrees on boundaries.
  v_window := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.verify_attempts as va (ip_hash, window_start, count)
  values (p_ip_hash, v_window, 1)
  on conflict (ip_hash, window_start)
    do update set count = va.count + 1
  returning va.count into v_count;

  -- Opportunistic cleanup; keeps the table from growing without a cron job.
  delete from public.verify_attempts
   where window_start < now() - make_interval(secs => p_window_seconds * 3);

  return v_count <= p_limit;
end;
$$;

revoke all on function public.check_verify_rate_limit(text, integer, integer) from public;
grant execute on function public.check_verify_rate_limit(text, integer, integer) to anon, authenticated;
