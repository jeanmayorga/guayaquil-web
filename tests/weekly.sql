-- Solo en una base local de prueba, tras instalar todas las migraciones.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('30000000-0000-4000-8000-000000000011','cliente@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000012','equipo@example.invalid',now());
insert into agenda_private.editors values ('30000000-0000-4000-8000-000000000012');
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
set local role anon;
do $$
declare
 draft jsonb:='{"action":"create","fingerprint":"demo","poster":{"style":"rio","entries":[{"key":"una","at":"2099-01-01T20:00:00","venue":"Sala A"}]}}';
 order1 jsonb;
 payment jsonb;
 correction jsonb;
begin
 begin
   perform public.weekly_gateway('{"action":"find"}');
   raise exception 'Sin clave de servidor';
 exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 begin
   perform public.weekly_member('{"action":"mine"}');
   raise exception 'Sin sesión';
 exception when insufficient_privilege then null;end;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000011',true);
 begin
   perform public.weekly_member(draft);
   raise exception 'Sin correo confirmado';
 exception when sqlstate 'PT403' then null;end;
 perform public.city_member('{"action":"confirmed","email":"cliente@example.invalid"}');
 order1:=public.weekly_member(draft);
 assert order1->>'status'='creating' and order1->>'cents'='1500';
 begin
   perform public.weekly_member(draft);
   raise exception 'Pedido en proceso duplicado';
 exception when sqlstate 'PT409' then null;end;
 order1:=public.weekly_member(jsonb_build_object('action','ready','id',order1->>'id','url','https://pay.payphonetodoesposible.com/test'));
 assert order1->>'status'='pending' and public.weekly_member(draft)->>'id'=order1->>'id';
 assert not (public.weekly_member('{"action":"mine"}')#>'{orders,0}' ? 'checkout_url');
 begin
   perform public.weekly_member(jsonb_set(draft,'{poster,entries,0,venue}','"Sala B"'));
   raise exception 'Compra con una muestra distinta';
 exception when sqlstate 'PT409' then null;end;
 payment:=jsonb_build_object('action','paid','amount',1500,'currency','USD','transactionId',88991,'reference',order1->>'reference');
 correction:=jsonb_build_object('action','correct','id',order1->>'id','poster',jsonb_set(draft->'poster','{entries,0,at}','"2099-01-01T21:00:00"'));
 begin
   perform public.weekly_gateway(payment);
   raise exception 'El comprador no debe confirmar su propio pago';
 exception when insufficient_privilege then null;end;
 begin
   perform public.weekly_member(correction);
   raise exception 'Corrección antes del pago';
 exception when sqlstate 'PT409' then null;end;
 begin
   perform public.weekly_member('{"action":"desk"}');
   raise exception 'Cliente sin permisos de edición';
 exception when insufficient_privilege then null;end;
 set local role anon;
 begin
   perform public.weekly_gateway(payment||'{"amount":1499}');
   raise exception 'Monto incorrecto';
 exception when sqlstate 'PT422' then null;end;
 begin
   perform public.weekly_gateway(payment||'{"currency":"EUR"}');
   raise exception 'Moneda incorrecta';
 exception when sqlstate 'PT422' then null;end;
 assert public.weekly_gateway(payment||'{"action":"empty"}')->>'status'='pending';
 assert public.weekly_gateway(payment)->>'status'='paid';
 assert public.weekly_gateway(payment)->>'status'='paid';
 assert public.weekly_gateway(payment||'{"action":"failed"}')->>'status'='paid';
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000012',true);
 assert public.weekly_member('{"action":"mine"}')->'orders'='[]';
 begin
   perform public.weekly_member(jsonb_build_object('action','get','id',order1->>'id'));
   raise exception 'Acceso a una descarga ajena';
 exception when sqlstate 'PT404' then null;end;
 assert public.weekly_member('{"action":"proposal","venue":"Sala A","stage":"sent","note":""}')#>>'{proposals,0,stage}'='sent';
 assert public.weekly_member('{"action":"proposal","venue":"Sala A","stage":"interested","note":""}')#>>'{proposals,0,stage}'='interested';
 assert jsonb_array_length(public.weekly_member('{"action":"desk"}')->'proposals')=1;
 assert public.weekly_member('{"action":"desk"}')#>>'{orders,0,status}'='paid';
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000011',true);
 assert public.weekly_member(draft)->>'status'='paid';
 begin
   perform public.weekly_member(jsonb_set(correction,'{poster,entries,0,venue}','"Otro"'));
   raise exception 'Cambio de local';
 exception when sqlstate 'PT422' then null;end;
 begin
   perform public.weekly_member(jsonb_set(correction,'{poster,entries,0,at}','"2099-01-02T21:00:00"'));
   raise exception 'Cambio de día';
 exception when sqlstate 'PT422' then null;end;
 assert public.weekly_member(correction)->>'updated_once'='true';
 begin
   perform public.weekly_member(correction);
   raise exception 'Segunda corrección';
 exception when sqlstate 'PT409' then null;end;
end $$;
rollback;
