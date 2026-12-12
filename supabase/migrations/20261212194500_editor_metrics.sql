begin;
-- Contadores acumulados, sin filas de visitantes ni URLs. Los informes externos
-- se cargan aparte y nunca se envían como parte de la aplicación pública.
create table agenda_private.usage_daily (
 day date not null,
 section text not null check (section in ('inicio','events','ficha','descubrir','hoy','cine','comer','planes','ruta','guia','futbol','tickets','guardados')),
 action text not null check (action in ('view','ticket_click','cine_open','cine_choose','cine_compare','cine_buy','cine_add','cine_meal','today_request','nearby_open','promo_open','meal_menu','event_meal','plan_save','plan_whatsapp','share_whatsapp','search_no_results')),
 n bigint not null default 1 check(n>0),
 primary key(day,section,action)
);
create table agenda_private.site_reports(
 singleton boolean primary key default true check(singleton),
 started timestamptz not null default now(),
 google jsonb
);
insert into agenda_private.site_reports(singleton) values(true);
alter table agenda_private.site_reports enable row level security;
alter table agenda_private.usage_daily enable row level security;
revoke all on agenda_private.usage_daily,agenda_private.site_reports from public,anon,authenticated;

create function public.record_city_metric(section_key text,action_key text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not agenda_private.is_writer() then raise insufficient_privilege; end if;
 insert into agenda_private.usage_daily as d(day,section,action)
 values(timezone('America/Guayaquil',now())::date,section_key,action_key)
 on conflict(day,section,action) do update set n=d.n+1;
end $$;
revoke all on function public.record_city_metric(text,text) from public,anon,authenticated;
grant execute on function public.record_city_metric(text,text) to anon;

create function public.city_metrics() returns jsonb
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
  'google',(select google from agenda_private.site_reports),
  'subscriptions',(select count(*) from public.agenda_push),
  'lists',(select count(*) from agenda_private.ballots where created_at>now()-interval '30 days'),
  'saved',(select count(*) from agenda_private.saves where created_at>now()-interval '7 days'),
  'tickets',tickets);
end $$;
revoke all on function public.city_metrics() from public,anon,authenticated;
grant execute on function public.city_metrics() to authenticated;
notify pgrst,'reload schema';
commit;
