-- Base aislada, con reloj de la campaña. Sin transacciones externas.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('30000000-0000-4000-8000-000000000041','host@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000042','team@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000043','other@example.invalid',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8'))) on conflict(singleton) do update set digest=excluded.digest;
insert into agenda_private.editors values('30000000-0000-4000-8000-000000000042');
do $$
declare
 a uuid:='30000000-0000-4000-8000-000000000041';
 b uuid:='30000000-0000-4000-8000-000000000043';
 team uuid:='30000000-0000-4000-8000-000000000042';
 slot text:='gye-monigotes-2026';
 ad jsonb:='{"title":"Demo","product":"sponsor","image":"AAAA","link":"https://example.org","rate":5}';
 x uuid; y uuid; o jsonb; pay jsonb;
begin
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 insert into agenda_private.confirmed(user_id,email) select id,email from auth.users where id in (a,b);
 insert into agenda_private.inbox(kind,owner_id,target,details) values('campaign',a,slot,ad) returning id into x;
 insert into agenda_private.inbox(kind,owner_id,target,details) values('campaign',b,slot,ad) returning id into y;
 update agenda_private.inbox set status='approved',reviewer=team,expires_at=now()+interval '30 days' where id in (x,y);
 assert public.monigotes_ad()='{"state":"available"}';
 perform set_config('request.jwt.claim.sub',a::text,true);
 o:=public.sponsor_order(jsonb_build_object('campaign',x,'target',slot));
 assert public.monigotes_ad()='{"state":"reserved"}';
 perform set_config('request.jwt.claim.sub',b::text,true);
 begin perform public.sponsor_order(jsonb_build_object('campaign',y,'target',slot));raise exception 'Double booking';exception when sqlstate 'PT409' then null;end;
 update agenda_private.shop_orders set status='failed' where id=(o->>'id')::uuid;
 assert public.monigotes_ad()='{"state":"available"}';
 o:=public.sponsor_order(jsonb_build_object('campaign',y,'target',slot));
 update agenda_private.shop_orders set status='pending' where id=(o->>'id')::uuid;
 pay:=jsonb_build_object('action','paid','amount',10000,'transactionId',12345,'currency','USD','reference',o->>'reference');
 assert public.shop_gateway(pay)->>'status'='paid';
 assert public.shop_gateway(pay)->>'status'='paid';
 assert public.monigotes_ad()->>'state'='paid';
 assert (select expires_at from agenda_private.shop_orders where id=(o->>'id')::uuid)='2027-01-02 00:00-05'::timestamptz;
 assert (select expires_at from agenda_private.inbox where id=y)='2027-01-02 00:00-05'::timestamptz;
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin perform public.sponsor_order(jsonb_build_object('campaign',x,'target',slot));raise exception 'Duplicate sale';exception when sqlstate 'PT409' then null;end;
end $$;
rollback;
