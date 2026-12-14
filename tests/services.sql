-- Solo en PostgreSQL local con las migraciones del proyecto.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('30000000-0000-4000-8000-000000000041','host@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000042','other@example.invalid',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
insert into agenda_private.organizer_events (id,slug,owner_id,published,fields) values
 ('40000000-0000-4000-8000-000000000041','org-teatro','30000000-0000-4000-8000-000000000041',true,'{}');
insert into public.events(slug,source_id,name,start_at,end_at) values('org-teatro','org-40000000-0000-4000-8000-000000000041','Teatro',now()+interval '2 days',now()+interval '3 days');
insert into agenda_private.inbox(owner_id,target,kind,status,details) values
 ('30000000-0000-4000-8000-000000000041','negocio-cafe-tienda-041','business','approved','{"name":"Café"}'),
 ('30000000-0000-4000-8000-000000000041','negocio-bar','business','pending','{"name":"Bar"}');
set local role anon;

do $$
declare
 actor text:='30000000-0000-4000-8000-000000000041';
 other text:='30000000-0000-4000-8000-000000000042';
 sku text; i int:=0; amt integer; cfg jsonb; body jsonb; item jsonb; paid jsonb; page jsonb; request jsonb; ticket jsonb;
 nextday text:=to_char(timezone('America/Guayaquil',now())+interval '2 days','YYYY-MM-DD');
begin
 begin
   perform public.service_public('{"action":"links"}');
   raise exception 'anon sin servidor';
 exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',actor,true);
 perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
 begin
   perform public.service_member('{"action":"create","product":"booking","target":"negocio-bar","config":{}}');
   raise exception 'negocio sin aprobar';
 exception when sqlstate 'PT422' then null;end;
 foreach sku in array array['menu','profile','poster','booking'] loop
   i:=i+1;
   amt:=(array[1900,2900,700,3900])[i];
   cfg:=case sku when 'poster' then '{"entry":{"name":"Teatro"}}'::jsonb when 'menu' then '{"kind":"menu"}'::jsonb when 'booking' then '{"kind":"booking","times":["18:00"],"days":[1,2,3,4,5,6,7],"capacity":3,"closed":[]}'::jsonb else '{"kind":"profile","name":"Teatro"}'::jsonb end;
   body:=jsonb_build_object('action','create','product',sku,'target',case sku when 'poster' then repeat('a',64) else 'negocio-cafe-tienda-041' end,'config',cfg);
   item:=public.service_member(body);
   assert (item->>'cents')::int=amt and item->>'status'='creating';
   item:=public.shop_member(jsonb_build_object('action','ready','id',item->>'id','url','https://pay.payphonetodoesposible.com/test'));
   assert public.service_member(body)->>'id'=item->>'id';
   assert not exists(select from jsonb_array_elements(public.service_member('{"action":"desk"}')->'pages') p where p->>'product'=sku);
   if sku='poster' then
    begin
     perform public.service_member(jsonb_build_object('action','poster','id',item->>'id'));
     raise exception 'afiche antes de pagar';
    exception when sqlstate 'PT404' then null;end;
   end if;
   paid:=jsonb_build_object('action','paid','amount',amt,'transactionId',85000+i,'currency','USD','reference',item->>'reference');
   set local role anon;
   begin
    perform public.shop_gateway(paid||'{"amount":10}'::jsonb);
    raise exception 'importe errado';
   exception when sqlstate 'PT422' then null;end;
   assert public.shop_gateway(paid)->>'status'='paid';
   assert public.shop_gateway(paid)->>'status'='paid';
   set local role authenticated;
   assert public.shop_member(jsonb_build_object('action','get','id',item->>'id'))->>'share' is null;
   if sku='poster' then
      assert public.service_member(jsonb_build_object('action','poster','id',item->>'id'))=cfg;
      assert public.service_member(body)->>'id'=item->>'id';
      continue;
   end if;
   select value into strict page from jsonb_array_elements(public.service_member('{"action":"desk"}')->'pages') where value->>'product'=sku;
   assert (page->>'expires_at')::timestamptz=now()+interval '1 month';
   begin
     perform public.service_member(body);
     raise exception 'se cobró dos veces el mismo mes';
   exception when sqlstate 'PT409' then null;end;
   request:=jsonb_build_object('action','read','id',page->>'id');
   perform set_config('request.jwt.claim.sub',other,true);
   perform public.city_member('{"action":"confirmed","email":"other@example.invalid"}');
   assert public.service_member('{"action":"desk"}')->'pages'='[]'::jsonb;
   begin
     perform public.service_member(request||'{"action":"pause","active":false}');
     raise exception 'edición de página de terceros';
   exception when sqlstate 'PT404' then null;end;
   perform set_config('request.jwt.claim.sub',actor,true);
   perform public.service_member(request||'{"action":"pause","active":false}');
   set local role anon;
   begin perform public.service_public(request);raise exception 'publicada en pausa';exception when sqlstate 'PT404' then null;end;
   set local role authenticated;
   perform public.service_member(request||'{"action":"pause","active":true}');
   perform public.service_member(request||jsonb_build_object('action','save','product',sku,'config',cfg));
   set local role anon;
   assert public.service_public(request)->'config'=cfg;
   assert not (public.service_public(request) ? 'owner_id');
   if sku='profile' then
     assert public.service_public(request)#>>'{events,0,slug}'='org-teatro';
     perform public.service_public(request||'{"action":"visit"}');
     perform public.service_public(request||'{"action":"click"}');
     set local role authenticated;
     assert exists(select from jsonb_array_elements(public.service_member('{"action":"desk"}')->'pages') p where p#>>'{stats,clicks}'='1' and p#>>'{stats,views}'='1');
   elsif sku='booking' then
     assert public.service_public(request)->>'related' is not null;
     body:=request||jsonb_build_object('action','book','name','Demo','phone','593999999999','guests',2,'at',nextday||'T18:00');
     begin perform public.service_public(body||jsonb_build_object('at',nextday||'T19:00'));raise exception 'fuera de horario';exception when sqlstate 'PT422' then null;end;
     ticket:=public.service_public(body);
     assert public.service_public(request)->'used'->>(nextday||'T18:00')='2';
     assert position('593999999999' in public.service_public(request)::text)=0;
     begin perform public.service_public(body||'{"phone":"593988888888"}');raise exception 'excedió capacidad';exception when sqlstate 'PT409' then null;end;
     perform public.service_public(request||jsonb_build_object('action','cancel','booking',ticket->>'receipt'));
     assert public.service_public(request)->'used'='{}'::jsonb;
   end if;
   set local role authenticated;
 end loop;
end $$;
reset role;
do $$
declare page agenda_private.service_pages;item jsonb;
begin
 select * into strict page from agenda_private.service_pages where product='menu' and owner_id='30000000-0000-4000-8000-000000000041';
 update agenda_private.service_pages set expires_at=now()-interval '1 hour' where id=page.id;
 set local role anon;
 begin perform public.service_public(jsonb_build_object('id',page.id,'action','read'));raise exception 'página vencida';exception when sqlstate 'PT404' then null;end;
 set local role authenticated;
 item:=public.service_member(jsonb_build_object('action','create','product','menu','target',page.target,'config',page.config));
 perform public.shop_member(jsonb_build_object('action','ready','id',item->>'id','url','https://pay.payphonetodoesposible.com/test'));
 set local role anon;
 perform public.shop_gateway(jsonb_build_object('action','paid','amount',1900,'transactionId',95000,'currency','USD','reference',item->>'reference'));
 assert public.service_public(jsonb_build_object('id',page.id,'action','read'))->>'id'=page.id::text;
end $$;
rollback;
