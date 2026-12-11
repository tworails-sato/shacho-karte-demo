-- Additive only. Apply to a Preview database first.
create table if not exists public.v3_diagnoses (
  id uuid primary key default gen_random_uuid(),
  owner_hash text not null,
  answer_hash text not null,
  ip_hash text not null,
  environment text not null check (environment in ('preview','production')),
  status text not null default 'generating' check (status in ('generating','complete','failed')),
  question_version text not null,
  scoring_version text not null,
  answers_json jsonb not null,
  attributes_json jsonb not null,
  result_json jsonb,
  scores_json jsonb,
  model text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  contact_json jsonb,
  contact_at timestamptz,
  unique (environment,owner_hash,answer_hash)
);
create index if not exists v3_diagnoses_env_created on public.v3_diagnoses(environment,created_at);
create index if not exists v3_diagnoses_env_ip_created on public.v3_diagnoses(environment,ip_hash,created_at);
create index if not exists v3_diagnoses_contact on public.v3_diagnoses(environment,contact_at desc) where contact_at is not null;
alter table public.v3_diagnoses enable row level security;
revoke all on public.v3_diagnoses from public,anon,authenticated;
grant select,insert,update on public.v3_diagnoses to service_role;

create or replace function public.v3_reserve_diagnosis(
  p_owner text, p_answer text, p_ip text, p_environment text, p_day_limit integer, p_ip_limit integer,
  p_question text, p_scoring text, p_answers jsonb, p_attributes jsonb
) returns table (reservation text, diagnosis_id uuid)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_existing public.v3_diagnoses%rowtype;
  v_start timestamptz := date_trunc('day',now() at time zone 'UTC') at time zone 'UTC';
begin
  perform pg_advisory_xact_lock(28874, case when p_environment='production' then 1 else 2 end);
  select d.* into v_existing from public.v3_diagnoses d where d.environment=p_environment and d.owner_hash=p_owner and d.answer_hash=p_answer;
  if found then
    return query select v_existing.status,v_existing.id;
    return;
  end if;
  if (select count(*) from public.v3_diagnoses d where d.environment=p_environment and d.created_at>=v_start) >= p_day_limit
     or (select count(*) from public.v3_diagnoses d where d.environment=p_environment and d.ip_hash=p_ip and d.created_at>=v_start) >= p_ip_limit
     or (select count(*) from public.v3_diagnoses d where d.environment=p_environment and d.owner_hash=p_owner and d.created_at>=v_start) >= p_ip_limit then
    return query select 'limited'::text,null::uuid;
    return;
  end if;
  insert into public.v3_diagnoses(owner_hash,answer_hash,ip_hash,environment,question_version,scoring_version,answers_json,attributes_json)
    values(p_owner,p_answer,p_ip,p_environment,p_question,p_scoring,p_answers,p_attributes)
    returning id into v_existing.id;
  return query select 'reserved'::text,v_existing.id;
end;
$$;
revoke all on function public.v3_reserve_diagnosis(text,text,text,text,integer,integer,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.v3_reserve_diagnosis(text,text,text,text,integer,integer,text,text,jsonb,jsonb) to service_role;
