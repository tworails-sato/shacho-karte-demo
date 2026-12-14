-- Append-only: restore creates a new revision; never rewrite a diagnosis.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

create table public.v3_library_revisions (
  environment text not null check (environment in ('preview','production')),
  id text not null,
  revision integer not null check (revision > 0),
  kind text not null check (kind in ('principle','core','auxiliary','case')),
  status text not null check (status in ('draft','active','inactive')),
  fields jsonb not null,
  original jsonb,
  created_at timestamptz not null default now(),
  primary key(environment,id,revision)
);
alter table public.v3_library_revisions enable row level security;
revoke all on public.v3_library_revisions from public,anon,authenticated,service_role;
grant select,insert on public.v3_library_revisions to service_role;
create view public.v3_library_current with (security_invoker=true) as
  select distinct on(environment,id) environment,id,revision,kind,status,fields,created_at
  from public.v3_library_revisions order by environment,id,revision desc;
revoke all on public.v3_library_current from public,anon,authenticated,service_role;
grant select on public.v3_library_current to service_role;
commit;
