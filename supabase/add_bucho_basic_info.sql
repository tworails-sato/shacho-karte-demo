-- Run before deploying the Bucho basic-information form. Existing responses remain unchanged.
begin;
alter table public.bucho_responses
  add column if not exists basic_info_json jsonb;
comment on column public.bucho_responses.basic_info_json is
  'Bucho respondent company, name, email, department, position and management size. Null for legacy responses.';
commit;
