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
 payload jsonb;
 item jsonb;
 approved jsonb;
 guest jsonb;
 answer jsonb;
 ticket jsonb;
 sku text;
 i int:=0;
begin
 begin
  perform public.shop_gateway('{"action":"find"}');
  raise exception 'Sin permiso de servidor';
 exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',actor,true);
 begin
  perform public.shop_member('{"action":"create","product":"business","target":"negocio-cafe-tienda-041"}');
  raise exception 'Pedido sin confirmar correo';
 exception when sqlstate 'PT403' then null;end;
 perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
 assert jsonb_array_length(public.shop_member('{"action":"mine"}')->'spaces')=2;
 begin
  perform public.shop_member('{"action":"create","product":"business","target":"negocio-bar"}');
  raise exception 'Negocio no aprobado';
 exception when sqlstate 'PT422' then null;end;
 foreach sku in array array['premium','standard','event','business'] loop
   i:=i+1;
   payload:=jsonb_build_object('action','create','product',sku,'target',case sku when 'event' then 'org-teatro' when 'business' then 'negocio-cafe-tienda-041' else 'invite-'||repeat(i::text,64) end,
    'design',jsonb_build_object('date','2099-12-31T20:00','title','Reunión','music',''));
   item:=public.shop_member(payload);
   assert item->>'status'='creating' and (item->>'cents')::int=(array[1999,999,1000,1500])[i] and item->>'share' is null;
   item:=public.shop_member(jsonb_build_object('action','ready','id',item->>'id','url','https://pay.payphonetodoesposible.com/test'));
   assert public.shop_member(payload)->>'id'=item->>'id';
   assert not (public.shop_member('{"action":"mine"}')#>'{orders,0}' ? 'checkout_url');
   perform set_config('request.jwt.claim.sub',other,true);
   begin
     perform public.shop_member(jsonb_build_object('action','get','id',item->>'id'));
     raise exception 'Pedido ajeno';
   exception when sqlstate 'PT404' then null;end;
   perform set_config('request.jwt.claim.sub',actor,true);
   set local role anon;
   approved:=jsonb_build_object('action','paid','reference',item->>'reference','currency','USD','transactionId',75000+i,'amount',1);
   begin
     perform public.shop_gateway(approved);
     raise exception 'Pago por monto incorrecto';
   exception when sqlstate 'PT422' then null;end;
   approved:=approved||jsonb_build_object('amount',item->'cents');
   assert public.shop_gateway(approved)->>'status'='paid';
   assert public.shop_gateway(approved)->>'status'='paid';
   set local role authenticated;
   item:=public.shop_member(jsonb_build_object('action','get','id',item->>'id'));
   if i<=2 then
     assert item->>'share' is not null;
     guest:=jsonb_build_object('action','rsvp','share',item->>'share','guest',gen_random_uuid(),'attending',true,'name','Invitada');
     set local role anon;
     answer:=public.shop_guest(guest);
     assert public.shop_guest(guest)=answer;
     assert public.shop_guest(guest||jsonb_build_object('action','view','guest',gen_random_uuid()))->>'answer' is null;
     set local role authenticated;
     assert jsonb_array_length(public.shop_member(jsonb_build_object('action','guests','id',item->>'id'))->'guests')=1;
     if sku='premium' then
       ticket:=jsonb_build_object('action','admit','id',item->>'id','code',answer#>>'{answer,code}');
       assert public.shop_member(ticket)->>'duplicate'='false';
       assert public.shop_member(ticket)->>'duplicate'='true';
     else
       assert answer#>>'{answer,code}' is null;
     end if;
     perform public.shop_member(jsonb_build_object('action','visibility','id',item->>'id','active',false));
     set local role anon;
     begin
      perform public.shop_guest(guest||'{"action":"view"}');
      raise exception 'Enlace pausado';
     exception when sqlstate 'PT404' then null;end;
     set local role authenticated;
   else
     assert (item->>'expires_at')::timestamptz<=now()+case when i=3 then interval '7 days' else interval '30 days' end;
     if i=3 then assert (item->>'expires_at')::timestamptz=(select start_at at time zone 'America/Guayaquil' from public.events where slug='org-teatro');end if;
     begin
      perform public.shop_member(payload);
      raise exception 'Doble venta';
     exception when sqlstate 'PT409' then null;end;
   end if;
 end loop;
end $$;
reset role;
do $$ begin
 assert (select count(*) from agenda_private.inbox where details ? 'order' and owner_id='30000000-0000-4000-8000-000000000041' and status='approved')=2;
end $$;
rollback;
