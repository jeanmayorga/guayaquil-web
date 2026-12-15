-- Solo en la base aislada, con los roles y las migraciones del proyecto.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('40000000-0000-4000-8000-000000000001','editor@example.invalid',now()),
 ('40000000-0000-4000-8000-000000000002','autor@example.invalid',now());
insert into agenda_private.editors values('40000000-0000-4000-8000-000000000001');
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
insert into agenda_private.usage_daily values(timezone('America/Guayaquil',now())::date-28,'hoy','view',100);
set local role anon;
do $$
declare
 stats jsonb;
 banner jsonb := '{"utm_source":"ecuadorapi.com","utm_medium":"display","utm_campaign":"cedulas_202612","utm_content":"banner"}';
 modal jsonb := banner || '{"utm_content":"modal"}';
begin
 begin
  perform public.record_city_metric('cine','view');
  raise exception 'Falta comprobar al servidor';
 exception when insufficient_privilege then null;end;
 begin
  perform public.record_campaign_metric('inicio','view',banner,true);
  raise exception 'Falta comprobar la credencial para las campañas';
 exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 begin
  perform public.city_metrics();
  raise exception 'Acceso anónimo';
 exception when insufficient_privilege then null;end;
 begin
  perform public.record_city_metric('cuenta','view');
  raise exception 'Acepta ruta privada';
 exception when check_violation then null;end;
 perform public.record_city_metric('cine','view');
 perform public.record_city_metric('cine','view');
 perform public.record_city_metric('cine','cine_buy');
 begin
  perform public.record_campaign_metric('inicio','view',banner || '{"code":"xyz"}',true);
  raise exception 'Acepta parámetros adicionales';
 exception when check_violation then null;end;
 begin
  perform public.record_campaign_metric('inicio','view',banner || '{"utm_term":"a@example.org"}',true);
  raise exception 'Acepta correo';
 exception when check_violation then null;end;
 begin
  perform public.record_campaign_metric('inicio','plan_save',banner,true);
  raise exception 'Una acción no puede iniciar una visita';
 exception when check_violation then null;end;
 perform public.record_campaign_metric('inicio','view',banner,true);
 perform public.record_campaign_metric('inicio','view',banner,false);
 perform public.record_campaign_metric('ficha','view',banner,false);
 perform public.record_campaign_metric('ficha','plan_save',banner,false);
 perform public.record_campaign_metric('ficha','ticket_click',banner,false);
 perform public.record_campaign_metric('inicio','view',modal,true);
 perform public.record_campaign_metric('cine','cine_buy',modal,false);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
 begin
  perform public.city_metrics();
  raise exception 'Acceso de autor';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
 begin
  perform * from agenda_private.site_reports;
  raise exception 'Acceso directo';
 exception when insufficient_privilege then null;end;
 stats:=public.city_metrics();
 assert jsonb_array_length(stats->'daily')=6;
 assert stats->'daily' @> '[{"section":"inicio","action":"view","n":3}]';
 assert stats->'daily' @> '[{"section":"cine","action":"cine_buy","n":2}]';
 assert stats->>'campaignSince'=stats->>'today';
 assert jsonb_array_length(stats->'campaigns')=2;
 assert stats->'campaigns' @> '[{"utm_source":"ecuadorapi.com","utm_content":"banner","visits":1,"views":3,"event_views":1,"saves":1,"ticket_clicks":1}]';
 assert stats->'campaigns' @> '[{"utm_content":"modal","visits":1,"views":1,"event_views":0,"saves":0,"ticket_clicks":1}]';
 begin
  perform * from agenda_private.campaign_daily;
  raise exception 'Acceso directo a campañas';
 exception when insufficient_privilege then null;end;
 assert stats->'daily' @> '[{"section":"cine","action":"view","n":2}]';
 assert stats->'tickets'='null'::jsonb;
 reset role;
 insert into agenda_private.ticket_team values('40000000-0000-4000-8000-000000000001');
 set local role authenticated;
 assert public.city_metrics()->'tickets'->>'pending'='0';
end $$;
rollback;
