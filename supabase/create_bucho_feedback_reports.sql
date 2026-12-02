-- Run after create_bucho_responses.sql. Safe to rerun.
begin;
create table if not exists public.bucho_feedback_reports (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null unique references public.bucho_responses(id) on delete cascade,
  comments_json jsonb not null default '{}'::jsonb check (jsonb_typeof(comments_json) = 'object'),
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.bucho_feedback_reports enable row level security;
revoke all on public.bucho_feedback_reports from anon, authenticated;
grant select, insert, update on public.bucho_feedback_reports to service_role;
commit;
