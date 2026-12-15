begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

create table public.karte_results (
  id uuid primary key,
  created_at timestamptz not null default now(),
  environment text not null check (environment in ('production','preview')),
  answers jsonb not null,
  scores jsonb not null,
  next_step_text text,
  attribution jsonb not null default '{}'::jsonb
);
create index karte_results_env_created on public.karte_results(environment, created_at);

create table public.karte_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  result_id uuid not null unique references public.karte_results(id),
  email text not null check (char_length(email) between 3 and 254),
  company_name text not null check (char_length(company_name) between 1 and 100)
);

create table public.karte_funnel_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  environment text not null check (environment in ('production','preview')),
  funnel_id text not null,
  event text not null check (event in ('started','answered','meeting_clicked')),
  unique (environment, funnel_id, event)
);
create index karte_funnel_events_env_created on public.karte_funnel_events(environment, created_at);

alter table public.karte_results enable row level security;
alter table public.karte_leads enable row level security;
alter table public.karte_funnel_events enable row level security;
revoke all on public.karte_results, public.karte_leads, public.karte_funnel_events
  from public, anon, authenticated, service_role;
grant select, insert on public.karte_results, public.karte_leads, public.karte_funnel_events to service_role;
commit;
