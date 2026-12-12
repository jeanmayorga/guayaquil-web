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
declare stats jsonb;
begin
 begin
  perform public.record_city_metric('cine','view');
  raise exception 'Falta comprobar al servidor';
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
 assert jsonb_array_length(stats->'daily')=2;
 assert stats->'daily' @> '[{"section":"cine","action":"view","n":2}]';
 assert stats->'tickets'='null'::jsonb;
 reset role;
 insert into agenda_private.ticket_team values('40000000-0000-4000-8000-000000000001');
 set local role authenticated;
 assert public.city_metrics()->'tickets'->>'pending'='0';
end $$;
rollback;
