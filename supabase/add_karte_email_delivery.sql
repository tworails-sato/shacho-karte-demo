begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

-- Retain existing PDF leads without treating their company name as a person's name.
alter table public.karte_leads
  alter column company_name drop not null,
  add column recipient_name text check (char_length(recipient_name) between 1 and 100),
  add column delivery_sent_at timestamptz,
  add constraint karte_leads_has_name check (company_name is not null or recipient_name is not null);
grant update (recipient_name, delivery_sent_at) on public.karte_leads to service_role;

alter table public.karte_funnel_events drop constraint karte_funnel_events_event_check;
alter table public.karte_funnel_events add constraint karte_funnel_events_event_check
  check (event in ('started','answered','meeting_clicked','result_registered'));
commit;
