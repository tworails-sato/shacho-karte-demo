-- Run in Supabase SQL Editor before enabling /bucho.
begin;

create table if not exists public.bucho_responses (
  id uuid primary key default gen_random_uuid(),
  result_token_hash text not null unique
    check (result_token_hash ~ '^[a-f0-9]{64}$'),
  answers_json jsonb not null check (jsonb_typeof(answers_json) = 'object'),
  result_json jsonb not null check (jsonb_typeof(result_json) = 'object'),
  logic_version text not null,
  completed_at timestamptz not null default now()
);

alter table public.bucho_responses enable row level security;
revoke all on public.bucho_responses from anon, authenticated;
grant select, insert on public.bucho_responses to service_role;

commit;
