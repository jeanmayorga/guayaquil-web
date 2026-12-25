begin;
set local lock_timeout = '5s';

-- One row per local day and set of public campaign labels, never per visitor.
alter table agenda_private.site_reports
  add column campaign_started timestamptz not null default now();

create table agenda_private.campaign_daily (
  day date not null,
  utm_source text not null check (utm_source <> ''),
  utm_medium text not null,
  utm_campaign text not null,
  utm_content text not null,
  utm_term text not null,
  visits bigint not null,
  views bigint not null,
  event_views bigint not null,
  saves bigint not null,
  ticket_clicks bigint not null,
  primary key (day,utm_source,utm_medium,utm_campaign,utm_content,utm_term)
);
alter table agenda_private.campaign_daily enable row level security;
revoke all on agenda_private.campaign_daily from public,anon,authenticated;

-- Preserve the original RPC for untagged traffic and clients on the old build.
create function public.record_campaign_metric(section_key text, action_key text, tags jsonb, entry boolean)
returns void language plpgsql security definer set search_path='' as $$
declare
  today date := timezone('America/Guayaquil',now())::date;
  src text := tags->>'utm_source';
  medium text := coalesce(tags->>'utm_medium','');
  campaign text := coalesce(tags->>'utm_campaign','');
  content text := coalesce(tags->>'utm_content','');
  term text := coalesce(tags->>'utm_term','');
begin
  -- Reuse writer authorization, section/action constraints and the site totals.
  perform public.record_city_metric(section_key,action_key);
  if src is null or entry is null or (entry and action_key <> 'view') or exists (
    select 1 from jsonb_each(tags) as t(k,v)
    where k not in ('utm_source','utm_medium','utm_campaign','utm_content','utm_term')
      or jsonb_typeof(v) <> 'string'
      or (tags->>k) collate "C" !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ._ -]{0,63}$'
      or (tags->>k) ~ '[0-9]{9}'
  ) then raise check_violation; end if;

  -- Bound new combinations from the public endpoint without losing site totals.
  if not exists (
    select from agenda_private.campaign_daily
    where (day,utm_source,utm_medium,utm_campaign,utm_content,utm_term)
      = (today,src,medium,campaign,content,term)
  ) and (select count(*) from agenda_private.campaign_daily where day=today) >= 500
    then return; end if;

  insert into agenda_private.campaign_daily as d
    (day,utm_source,utm_medium,utm_campaign,utm_content,utm_term,visits,views,event_views,saves,ticket_clicks)
  values (today,src,medium,campaign,content,term,entry::int,(action_key='view')::int,
    (action_key='view' and section_key='ficha')::int,(action_key='plan_save')::int,
    (action_key in ('ticket_click','cine_buy'))::int)
  on conflict (day,utm_source,utm_medium,utm_campaign,utm_content,utm_term)
  do update set visits=d.visits+excluded.visits,views=d.views+excluded.views,
    event_views=d.event_views+excluded.event_views,saves=d.saves+excluded.saves,
    ticket_clicks=d.ticket_clicks+excluded.ticket_clicks;
end $$;
revoke all on function public.record_campaign_metric(text,text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.record_campaign_metric(text,text,jsonb,boolean) to anon;

create or replace function public.city_metrics() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
 actor uuid := agenda_private.organizer();
 today date := timezone('America/Guayaquil',now())::date;
 tickets jsonb;
begin
 if not exists(select from agenda_private.editors where user_id=actor) then raise insufficient_privilege; end if;
 if exists(select from agenda_private.ticket_team where user_id=actor) then
   tickets:=jsonb_build_object(
    'pending',(select count(*) from agenda_private.ticket_requests where status='pending' and starts_at>timezone('America/Guayaquil',now())),
    'inquiries',(select count(*) from agenda_private.ticket_inquiries where not handled));
 end if;
 return jsonb_build_object(
  'today',today,
  'since',(select timezone('America/Guayaquil',started)::date from agenda_private.site_reports),
  'daily',coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from agenda_private.usage_daily d where day between today-27 and today),'[]'::jsonb),
  'campaignSince',(select timezone('America/Guayaquil',campaign_started)::date from agenda_private.site_reports),
  'campaigns',coalesce((select jsonb_agg(to_jsonb(c) order by c.day) from agenda_private.campaign_daily c where day between today-27 and today),'[]'::jsonb),
  'google',(select google from agenda_private.site_reports),
  'subscriptions',(select count(*) from public.agenda_push),
  'lists',(select count(*) from agenda_private.ballots where created_at>now()-interval '30 days'),
  'saved',(select count(*) from agenda_private.saves where created_at>now()-interval '7 days'),
  'tickets',tickets);
end $$;
notify pgrst,'reload schema';
commit;
