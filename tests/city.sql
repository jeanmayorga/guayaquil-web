-- Solo en una base de prueba, tras instalar todas las migraciones.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('30000000-0000-4000-8000-000000000001','local1@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000002','local2@example.invalid',now());
insert into agenda_private.team_invites values('30000000-0000-4000-8000-000000000002','local2@example.invalid',true,true);
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
insert into public.events(slug,name,start_at,end_at) values('test-ciudad','Ejemplo','2099-01-01','2099-01-01');
set local role anon;
do $$
declare id1 uuid; object1 jsonb; item jsonb; target1 text;
begin
 begin
  perform public.city_public('{"action":"directory"}');
  raise exception 'Falta control del servidor';
 exception when insufficient_privilege then null; end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 object1:=public.city_public('{"action":"create","plan":{"stops":[{},{}]}}');
 object1:=object1||'{"action":"vote","visitor":"a","choice":0}'::jsonb;
 assert public.city_public(object1)->'votes'='{"0":1}';
 assert public.city_public(object1)->'votes'='{"0":1}';
 assert public.city_public(object1||'{"visitor":"b"}')->'votes'='{"0":2}';
 assert public.city_public(object1||'{"choice":1}')->'votes'='{"0":1,"1":1}';
 begin
  perform public.city_public(object1||'{"choice":2}');
  raise exception 'Voto inexistente';
 exception when sqlstate 'PT422' then null;end;
 perform public.city_public('{"action":"save","visitor":"x","item":"test-ciudad","saved":true}');
 assert not (public.city_public('{"action":"directory"}')->'top' ? 'test-ciudad');
 perform public.city_public('{"action":"save","visitor":"y","item":"test-ciudad","saved":true}');
 assert public.city_public('{"action":"directory"}')->'top'->>'test-ciudad'='2';
 perform public.city_public('{"action":"report","target":"test-ciudad","details":{"field":"Duplicado","message":"Coincide con otra ficha"}}');
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 perform public.city_member('{"action":"confirmed","email":"local1@example.invalid"}');
 assert public.city_member('{"action":"mine"}')->>'verified'='true';
 begin
  perform public.city_member('{"action":"football"}');
  raise exception 'Usuario sin acceso a fuentes';
 exception when insufficient_privilege then null;end;
 item:=public.city_member('{"action":"business","target":"","details":{"name":"Café prueba"}}');
 target1:=public.city_member('{"action":"mine"}')->'rows'->0->>'target';
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',true);
 perform public.city_member('{"action":"confirmed","email":"local2@example.invalid"}');
 begin
  perform public.city_member(jsonb_build_object('action','business','target',target1,'details','{}'::jsonb));
  raise exception 'Edición ajena';
 exception when insufficient_privilege then null;end;
 assert public.city_member('{"action":"desk"}')->'rows' @> '[{"kind":"report"}]';
 assert public.city_member('{"action":"desk"}')->'contributors' @> '[{"email":"local1@example.invalid","pending":1}]';
 perform public.city_member(jsonb_build_object('action','approve','id',(select entry->>'id' from jsonb_array_elements(public.city_member('{"action":"desk"}')->'rows') entry where entry->>'kind'='report'),'reason','Reporte verificado'));
 assert not (public.city_member('{"action":"desk"}')->'rows' @> '[{"kind":"report"}]');
 perform public.city_member('{"action":"football"}');
 perform public.city_member('{"action":"pin","target":"teatro","reason":"Ubicación probada","details":{"point":[-2.1,-79.9],"sector":"Centro"}}');
 assert public.city_member('{"action":"desk"}')->'pins'->'teatro'->>'sector'='Centro';
 perform public.city_member(item||'{"action":"reject","reason":"Falta el horario"}');
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 assert public.city_member('{"action":"mine"}')->'rows' @> '[{"reason":"Falta el horario"}]';
 item:=public.city_member(jsonb_build_object('action','business','target',target1,'details','{"name":"Café prueba","hours":["12:00-18:00"]}'::jsonb));
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000002',true);
 perform public.city_member(item||'{"action":"approve","reason":"Revisado"}');
 begin
  perform public.city_member(item||'{"action":"approve","reason":"Revisado"}');
  raise exception 'Doble aprobación';
 exception when sqlstate 'PT409' then null; end;
 perform public.city_member('{"action":"hide","reason":"Repetido","target":"test-ciudad"}');
 set local role anon;
 assert public.city_public('{"action":"directory"}')->'businesses' @> '[{"data":{"name":"Café prueba"}}]';
 perform set_config('request.headers','{}',true);
 assert not exists(select from public.events where slug='test-ciudad');
 set local role authenticated;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 perform public.city_member('{"action":"restore","reason":"Verificado","target":"test-ciudad"}');
 perform set_config('request.headers','{}',true);
 assert exists(select from public.events where slug='test-ciudad');
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000001',true);
 perform public.city_member(item||'{"action":"withdraw"}');
 set local role anon;
 assert public.city_public('{"action":"directory"}')->'businesses'='[]';
 reset role;
 assert not exists(select from agenda_private.team_invites);
 assert (select count(*) from agenda_private.ticket_team)=1;
end $$;
rollback;
