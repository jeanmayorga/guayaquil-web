begin;
set local lock_timeout='5s';
alter table agenda_private.shop_orders
 drop constraint shop_orders_product_check, drop constraint shop_order_price,
 add constraint shop_orders_product_check check(product in ('standard','premium','event','business','poster','menu','profile','booking','sponsor')),
 add constraint shop_order_price check(cents=case product
  when 'standard' then 999 when 'premium' then 1999 when 'event' then 1000 when 'business' then 1500
  when 'poster' then 700 when 'menu' then 1900 when 'profile' then 2900 when 'booking' then 3900 when 'sponsor' then 10000 end),
 add constraint sponsor_campaign_required check(product<>'sponsor' or campaign is not null);

create unique index sponsor_paid_once on agenda_private.shop_orders(campaign)
 where product='sponsor' and status='paid';
create index sponsor_waiting on agenda_private.shop_orders(created_at)
 where product='sponsor' and status='pending';

-- city_public solo muestra anuncios aprobados con vigencia futura.
-- La revisión permite pagar, pero no inicia la difusión.
create function agenda_private.sponsor_review() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.status='pending' and new.status='approved' then
   new.expires_at:=null;
   new.details:=new.details-'order';
 elsif new.status='closed' and exists(
   select from agenda_private.shop_orders where product='sponsor' and campaign=old.id and
    (status='pending' or (status='creating' and created_at>=now()-interval '2 minutes'))
 ) then raise sqlstate 'PT409';
 end if;
 return new;
end $$;
revoke all on function agenda_private.sponsor_review() from public,anon,authenticated;
create trigger sponsor_review before update of status on agenda_private.inbox for each row
 when (old.kind='campaign' and old.details->>'product'='sponsor')
 execute function agenda_private.sponsor_review();

create function public.sponsor_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=agenda_private.organizer();
 post agenda_private.inbox;
 item agenda_private.shop_orders;
 dest text;
begin
 if not agenda_private.verified(actor) then raise sqlstate 'PT403';end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,62));
 select * into post from agenda_private.inbox where id=(input->>'campaign')::uuid and owner_id=actor
  and target=input->>'target' and kind='campaign' and details->>'product'='sponsor'
  and status='approved' and reviewer is not null and expires_at is null and not(details ? 'order') for update;
 if not found then raise sqlstate 'PT409';end if;
 dest:='sponsor:'||post.target;
 update agenda_private.shop_orders set status='failed' where owner_id=actor and target=dest and product='sponsor'
  and status='creating' and created_at<now()-interval '2 minutes';
 select * into item from agenda_private.shop_orders where owner_id=actor and product='sponsor' and target=dest
  and (status in ('creating','pending') or (status='paid' and expires_at>now()))
  order by created_at desc limit 1 for update;
 if found then
   if item.campaign<>post.id or item.status<>'pending' then raise sqlstate 'PT409';end if;
   return to_jsonb(item);
 end if;
 if (select count(*) from agenda_private.shop_orders where owner_id=actor and created_at>now()-interval '1 hour')>=12
   then raise sqlstate 'PT429';end if;
 insert into agenda_private.shop_orders(owner_id,product,target,title,cents,campaign)
  values(actor,'sponsor',dest,post.details->>'title',10000,post.id) returning * into item;
 return to_jsonb(item);
end $$;
revoke all on function public.sponsor_order(jsonb) from public,anon,authenticated;
grant execute on function public.sponsor_order(jsonb) to authenticated;

-- Respaldo si el navegador se cierra antes de devolver el identificador de PayPhone.
create function public.sponsor_waiting() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 return coalesce((select jsonb_agg(reference) from (
  select reference from agenda_private.shop_orders where product='sponsor' and status='pending'
   and created_at between now()-interval '1 hour' and now()-interval '30 seconds'
  order by created_at desc limit 40
 ) q),'[]');
end $$;
revoke all on function public.sponsor_waiting() from public,anon,authenticated;
grant execute on function public.sponsor_waiting() to anon;

-- La orden y su anuncio se activan en la misma transacción.
create or replace function public.shop_gateway(input jsonb) returns jsonb
language plpgsql security definer set search_path='' set timezone='America/Guayaquil' as $$
declare item agenda_private.shop_orders; ad uuid; until_time timestamptz; cfg jsonb;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 select * into item from agenda_private.shop_orders where reference=input->>'reference' for update;
 if not found or item.status='creating' then raise sqlstate 'PT404';end if;
 if item.status='pending' and input->>'action'='paid' then
   if (input->>'amount')::int is distinct from item.cents or input->>'currency' is distinct from 'USD'
     or coalesce((input->>'transactionId')::bigint,0)<=0 then raise sqlstate 'PT422';end if;
   if item.product='sponsor' then
      until_time:=now()+interval '30 days';
      update agenda_private.inbox set expires_at=until_time,details=details||jsonb_build_object('order',item.id)
       where id=item.campaign and owner_id=item.owner_id and kind='campaign' and status='approved'
         and details->>'product'='sponsor' and 'sponsor:'||target=item.target and expires_at is null
         and not (details ? 'order') returning id into ad;
      if not found then raise sqlstate 'PT409';end if;
   elsif item.product in ('event','business') then
      until_time:=case when item.product='event' then least(now()+interval '7 days',item.expires_at) else now()+interval '30 days' end;
      insert into agenda_private.inbox(kind,owner_id,target,details,status,decided_at,expires_at)
       values('campaign',item.owner_id,item.target,jsonb_build_object('product',case item.product when 'event' then 'featured' else 'premium' end,
        'title',item.title,'order',item.id),'approved',now(),until_time) returning id into ad;
   elsif item.product in ('profile','menu','booking') then
      select config into strict cfg from agenda_private.service_payload where order_id=item.id;
      insert into agenda_private.service_pages as p(owner_id,product,target,title,config,expires_at)
        values(item.owner_id,item.product,split_part(item.target,':',2),item.title,cfg,now()+interval '1 month')
      on conflict(owner_id,product,target) do update set
        expires_at=greatest(now(),p.expires_at)+interval '1 month',title=excluded.title,config=excluded.config,active=true
      returning expires_at into until_time;
   end if;
   update agenda_private.shop_orders set status='paid',paid_at=now(),checkout_url=null,transaction_id=(input->>'transactionId')::bigint,
      campaign=ad,expires_at=until_time,share=case when item.product in ('standard','premium') then gen_random_uuid() end where id=item.id returning * into item;
 elsif item.status='pending' and (input->>'action'='failed' or
   (input->>'action'='empty' and item.created_at<now()-interval '15 minutes')) then
   update agenda_private.shop_orders set status='failed',checkout_url=null where id=item.id returning * into item;
   delete from agenda_private.invitations where order_id=item.id;
 end if;
 return jsonb_build_object('cents',item.cents,'status',item.status,'product',item.product);
end $$;
notify pgrst,'reload schema';
commit;
