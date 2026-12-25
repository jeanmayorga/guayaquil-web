-- Solo en PostgreSQL local con las migraciones del proyecto.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('30000000-0000-4000-8000-000000000041','host@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000042','team@example.invalid',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8'))) on conflict(singleton) do update set digest=excluded.digest;
insert into agenda_private.editors values('30000000-0000-4000-8000-000000000042');
set local role anon;
do $$
declare
 who text:='30000000-0000-4000-8000-000000000041';
 team text:='30000000-0000-4000-8000-000000000042';
 request jsonb; payload jsonb; item jsonb; original jsonb; payment jsonb; ad jsonb;
begin
 begin perform public.sponsor_waiting();raise exception 'Cola pública';exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',who,true);
 perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
 request:=public.city_member('{"action":"campaign","target":"gye-barrio-urdesa","details":{"product":"sponsor","title":"Ejemplo local","rate":5}}');
 payload:=jsonb_build_object('campaign',request->'id','target','gye-barrio-urdesa');
 begin perform public.sponsor_order(payload);raise exception 'Sin revisión';exception when sqlstate 'PT409' then null;end;
 perform set_config('request.jwt.claim.sub',team,true);
 perform public.city_member('{"action":"confirmed","email":"team@example.invalid"}');
 perform public.city_member(request||'{"action":"approve","reason":"Aprobada"}');
 begin perform public.sponsor_order(payload);raise exception 'Otra cuenta';exception when sqlstate 'PT409' then null;end;
 set local role anon;
 assert public.city_public('{"action":"directory"}')->'ads'='[]';
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',who,true);
 begin perform public.sponsor_order(payload||'{"target":"gye-barrio-centro"}');raise exception 'Otro destino';exception when sqlstate 'PT409' then null;end;
 item:=public.sponsor_order(payload||'{"amount":1,"title":"título alterado"}');
 assert item->>'status'='creating' and item->>'title'='Ejemplo local' and (item->>'cents')::int=10000;
 begin perform public.sponsor_order(payload);raise exception 'Doble creación';exception when sqlstate 'PT409' then null;end;
 perform public.shop_member(jsonb_build_object('action','abort','id',item->>'id'));
 original:=public.sponsor_order(payload);
 perform public.shop_member(jsonb_build_object('action','ready','id',original->>'id','url','https://pay.payphonetodoesposible.com/example'));
 assert public.sponsor_order(payload)->>'id'=original->>'id';
 begin perform public.city_member(request||'{"action":"withdraw"}');raise exception 'Retiro con cobro pendiente';exception when sqlstate 'PT409' then null;end;
 set local role anon;
 assert public.shop_gateway(jsonb_build_object('action','failed','reference',original->>'reference'))->>'status'='failed';
 assert public.city_public('{"action":"directory"}')->'ads'='[]';
 set local role authenticated;
 item:=public.sponsor_order(payload);
 perform public.shop_member(jsonb_build_object('action','ready','id',item->>'id','url','https://pay.payphonetodoesposible.com/example'));
 reset role;
 update agenda_private.shop_orders set created_at=now()-interval '1 minute' where id=(item->>'id')::uuid;
 set local role anon;
 assert public.sponsor_waiting()=jsonb_build_array(item->>'reference');
 payment:=jsonb_build_object('action','paid','amount',10000,'transactionId',12345,'currency','USD','reference',item->>'reference');
 begin perform public.shop_gateway(payment||'{"amount":9999}');raise exception 'Precio';exception when sqlstate 'PT422' then null;end;
 begin perform public.shop_gateway(payment||'{"currency":"EUR"}');raise exception 'Moneda';exception when sqlstate 'PT422' then null;end;
 assert public.city_public('{"action":"directory"}')->'ads'='[]';
 assert public.shop_gateway(payment)->>'status'='paid';
 assert public.shop_gateway(payment)->>'status'='paid';
 assert public.sponsor_waiting()='[]';
 assert public.city_public('{"action":"directory"}')->'ads'='[{"title":"Ejemplo local","target":"gye-barrio-urdesa","product":"sponsor"}]';
 set local role authenticated;
 ad:=public.city_member('{"action":"mine"}')#>'{rows,0}';
 assert ad#>>'{details,order}'=item->>'id' and (ad->>'expires_at')::timestamptz=now()+interval '30 days';
 assert (public.shop_member(jsonb_build_object('action','get','id',item->>'id'))->>'expires_at')::timestamptz=now()+interval '30 days';
 begin perform public.sponsor_order(payload);raise exception 'Segundo pago';exception when sqlstate 'PT409' then null;end;
 reset role;
 update agenda_private.inbox set expires_at=now()-interval '1 second' where id=(request->>'id')::uuid;
 set local role anon;
 assert public.city_public('{"action":"directory"}')->'ads'='[]';
end $$;
rollback;
