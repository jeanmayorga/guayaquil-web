-- Base de prueba local. No se envía correo.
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
 request jsonb; item jsonb; mail jsonb; claim jsonb; scenario text;
begin
 begin perform public.sponsor_mail('{"action":"claim"}'); raise exception 'Cola expuesta';exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 foreach scenario in array array['rejected','closed','paid','retry','other'] loop
   set local role authenticated;
   perform set_config('request.jwt.claim.sub',who,true);
   perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
   request:=public.city_member(jsonb_build_object('action','campaign','target','gye-barrio-urdesa','details',jsonb_build_object('product',case when scenario='other' then 'home' else 'sponsor' end,'title','Anuncio local','rate',5)));
   claim:=jsonb_build_object('action','claim','campaign',request->>'id');
   begin perform public.sponsor_mail(claim);raise exception 'Acceso de usuario a correos';exception when insufficient_privilege then null;end;
   perform set_config('request.jwt.claim.sub',team,true);
   perform public.city_member('{"action":"confirmed","email":"team@example.invalid"}');
   perform public.city_member(request||jsonb_build_object('action',case when scenario='rejected' then 'reject' else 'approve' end,'reason','Revisado'));
   if scenario='closed' then perform public.city_member(request||'{"action":"close","reason":"Retirado"}');end if;
   if scenario='paid' then
    perform set_config('request.jwt.claim.sub',who,true);
    item:=public.sponsor_order(claim||'{"target":"gye-barrio-urdesa"}');
    perform public.shop_member(jsonb_build_object('action','ready','id',item->>'id','url','https://pay.payphonetodoesposible.com/prueba'));
    set local role anon;
    perform public.shop_gateway(jsonb_build_object('action','paid','amount',10000,'transactionId',12345,'currency','USD','reference',item->>'reference'));
   end if;
   set local role anon;
   mail:=public.sponsor_mail(claim);
   if scenario<>'retry' then
    assert mail='[]';
   else
    assert jsonb_array_length(mail)=1 and mail#>>'{0,email}'='host@example.invalid';
    assert mail#>>'{0,campaign}'=request->>'id' and mail#>>'{0,target}'='gye-barrio-urdesa';
    assert public.sponsor_mail(claim)='[]';
    assert public.sponsor_mail('{"action":"states"}')->>(request->>'id')='queued';
    reset role;
    update agenda_private.sponsor_notices set next_attempt=now()-interval '1 second' where campaign=(request->>'id')::uuid;
    set local role anon;
    assert public.sponsor_mail('{"action":"claim"}')=mail;
    assert public.sponsor_mail(claim||jsonb_build_object('action','sent','receipt',gen_random_uuid()))='true';
    assert public.sponsor_mail('{"action":"states"}')->>(request->>'id')='sent';
    reset role;
    update agenda_private.sponsor_notices set next_attempt=now()-interval '1 second';
    set local role anon;
    assert public.sponsor_mail('{"action":"claim"}')='[]';
   end if;
 end loop;
end $$;
rollback;
