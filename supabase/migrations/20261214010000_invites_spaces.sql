begin;
set local lock_timeout='5s';

create table agenda_private.shop_orders(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 reference text unique not null default 'gya-'||replace(gen_random_uuid()::text,'-',''),
 product text not null check(product in ('standard','premium','event','business')),
 target text not null,
 title text not null,
 cents integer not null check(cents=case product when 'standard' then 999 when 'premium' then 1999 when 'event' then 1000 else 1500 end),
 status text not null default 'creating' check(status in ('creating','pending','paid','failed')),
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 transaction_id bigint unique,
 checkout_url text,
 campaign uuid references agenda_private.inbox(id),
 expires_at timestamptz,
 share uuid unique,
 active boolean not null default true,
 check ((status='paid')=(paid_at is not null and transaction_id is not null))
);
create unique index shop_pending on agenda_private.shop_orders(owner_id,target) where status in ('creating','pending');
create unique index shop_invited on agenda_private.shop_orders(owner_id,target) where status='paid' and share is not null;
create index shop_history on agenda_private.shop_orders(owner_id,created_at desc);
create table agenda_private.invitations(
 order_id uuid primary key references agenda_private.shop_orders(id) on delete cascade,
 design jsonb not null,
 starts_at timestamptz not null
);
create table agenda_private.invite_guests(
 order_id uuid not null references agenda_private.invitations(order_id) on delete cascade,
 guest uuid not null,
 name text not null check(length(name) between 2 and 60),
 attending boolean not null,
 code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
 registered_at timestamptz default now(),
 checked_at timestamptz,
 primary key(order_id,guest)
);
alter table agenda_private.shop_orders enable row level security;
alter table agenda_private.invitations enable row level security;
alter table agenda_private.invite_guests enable row level security;
revoke all on agenda_private.shop_orders,agenda_private.invitations,agenda_private.invite_guests from public,anon,authenticated;

-- Solo se puede destacar contenido del titular ya visible tras la revisión editorial.
create view agenda_private.shop_spaces as
 select e.owner_id, e.slug as target, 'event'::text as product, p.name as title,
    p.start_at at time zone 'America/Guayaquil' as cutoff
 from agenda_private.organizer_events e join public.events p on p.slug=e.slug and p.source_id='org-'||e.id::text
 where e.published and coalesce(p.sale_status,'') not in ('sold_out','postponed','inactive') and p.start_at>timezone('America/Guayaquil',now()) and
 not exists(select from agenda_private.hidden h where h.slug=e.slug)
 union all
 select owner_id,target,'business',details->>'name',null::timestamptz from agenda_private.inbox where kind='business' and status='approved';
revoke all on agenda_private.shop_spaces from public,anon,authenticated;

create function public.shop_member(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=agenda_private.organizer();
 op text:=input->>'action';
 sku text:=input->>'product';
 dest text:=input->>'target';
 item agenda_private.shop_orders;
 place agenda_private.shop_spaces;
 label text;
 start_time timestamptz;
 person agenda_private.invite_guests;
begin
 if op='mine' then
   return jsonb_build_object('verified',agenda_private.verified(actor),
    'spaces',coalesce((select jsonb_agg(to_jsonb(p)-'owner_id'||jsonb_build_object('until',
      (select max(expires_at) from agenda_private.inbox where target=p.target and kind='campaign' and status='approved' and expires_at>now()
       and details->>'product'=case p.product when 'event' then 'featured' else 'premium' end)))
      from agenda_private.shop_spaces p where owner_id=actor),'[]'),
    'orders',coalesce((select jsonb_agg(to_jsonb(o)-'owner_id'-'transaction_id'-'checkout_url' order by created_at desc)
      from agenda_private.shop_orders o where o.owner_id=actor and o.status in ('pending','paid','failed') and (o.status<>'failed' or o.created_at>now()-interval '1 day')),'[]'));
 elsif op='create' then
   if not agenda_private.verified(actor) then raise sqlstate 'PT403';end if;
   perform pg_advisory_xact_lock(hashtextextended(actor::text,62));
   with stale as (update agenda_private.shop_orders set status='failed' where owner_id=actor and status='creating' and created_at<now()-interval '2 minutes' returning id)
   delete from agenda_private.invitations where order_id in (select id from stale);
   if sku in ('event','business') then
     select * into place from agenda_private.shop_spaces where owner_id=actor and target=dest and product=sku;
     if not found or place.cutoff<now()+interval '15 minutes' then raise sqlstate 'PT422';end if;
     if exists(select from agenda_private.inbox where kind='campaign' and target=dest and status='approved' and expires_at>now()
       and details->>'product'=case sku when 'event' then 'featured' else 'premium' end) then raise sqlstate 'PT409';end if;
     label:=place.title;
   elsif sku in ('standard','premium') then
     label:=input#>>'{design,title}';
     start_time:=(input#>>'{design,date}')::timestamp at time zone 'America/Guayaquil';
     if dest!~'^invite-[0-9a-f]{64}$' or start_time<=now()+interval '15 minutes' or
       (sku='standard' and coalesce(input#>>'{design,music}','')<>'') then raise sqlstate 'PT422';end if;
   else raise sqlstate 'PT422';end if;
   select * into item from agenda_private.shop_orders where owner_id=actor and target=dest and (status in ('creating','pending') or (status='paid' and share is not null));
   if found then
     if item.status='creating' or item.product<>sku then raise sqlstate 'PT409';end if;
     return to_jsonb(item);
   end if;
   if (select count(*) from agenda_private.shop_orders where owner_id=actor and created_at>now()-interval '1 hour')>=12 then raise sqlstate 'PT429';end if;
   insert into agenda_private.shop_orders(owner_id,product,target,cents,title,expires_at)
     values(actor,sku,dest,case sku when 'standard' then 999 when 'premium' then 1999 when 'event' then 1000 else 1500 end,label,place.cutoff)
     returning * into item;
   if start_time is not null then
     insert into agenda_private.invitations values(item.id,input->'design',start_time);
   end if;
   return to_jsonb(item);
 end if;

 select * into item from agenda_private.shop_orders where id=(input->>'id')::uuid and owner_id=actor for update;
 if not found then raise sqlstate 'PT404';end if;
 if op='get' then return to_jsonb(item);end if;
 if op='ready' and item.status='creating' and input->>'url' like 'https://%' then
    update agenda_private.shop_orders set status='pending',checkout_url=input->>'url' where id=item.id returning * into item;
 elsif op='abort' and item.status='creating' then
    update agenda_private.shop_orders set status='failed' where id=item.id returning * into item;
    delete from agenda_private.invitations where order_id=item.id;
 elsif item.status='paid' and item.share is not null then
   if op='guests' then
     return jsonb_build_object('guests',coalesce((select jsonb_agg(jsonb_build_object('name',g.name,'attending',g.attending,'entered',g.checked_at is not null) order by registered_at)
       from agenda_private.invite_guests g where order_id=item.id),'[]'));
   elsif op='visibility' then
     update agenda_private.shop_orders set active=(input->>'active')::boolean where id=item.id returning * into item;
   elsif op='admit' and item.product='premium' and item.active then
     select * into person from agenda_private.invite_guests where order_id=item.id and code=input->>'code' and attending for update;
     if not found then raise sqlstate 'PT404';end if;
     if person.checked_at is null then
       update agenda_private.invite_guests set checked_at=now() where order_id=item.id and guest=person.guest;
     end if;
     return jsonb_build_object('name',person.name,'duplicate',person.checked_at is not null);
   else raise sqlstate 'PT409';end if;
 else raise sqlstate 'PT409';end if;
 return to_jsonb(item);
end $$;

-- En un único commit se acredita el cobro y se habilita el enlace o la campaña.
create function public.shop_gateway(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item agenda_private.shop_orders; ad uuid; until_time timestamptz;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 select * into item from agenda_private.shop_orders where reference=input->>'reference' for update;
 if not found or item.status='creating' then raise sqlstate 'PT404';end if;
 if item.status='pending' and input->>'action'='paid' then
   if (input->>'amount')::int is distinct from item.cents or input->>'currency' is distinct from 'USD'
     or coalesce((input->>'transactionId')::bigint,0)<=0 then raise sqlstate 'PT422';end if;
   if item.product in ('event','business') then
      until_time:=case when item.product='event' then least(now()+interval '7 days',item.expires_at) else now()+interval '30 days' end;
      insert into agenda_private.inbox(kind,owner_id,target,details,status,decided_at,expires_at)
       values('campaign',item.owner_id,item.target,jsonb_build_object('product',case item.product when 'event' then 'featured' else 'premium' end,
        'title',item.title,'order',item.id),'approved',now(),until_time) returning id into ad;
   end if;
   update agenda_private.shop_orders set status='paid',paid_at=now(),checkout_url=null,transaction_id=(input->>'transactionId')::bigint,
      campaign=ad,expires_at=until_time,share=case when ad is null then gen_random_uuid() end where id=item.id returning * into item;
 elsif item.status='pending' and (input->>'action'='failed' or
   (input->>'action'='empty' and item.created_at<now()-interval '15 minutes')) then
   update agenda_private.shop_orders set status='failed',checkout_url=null where id=item.id returning * into item;
   delete from agenda_private.invitations where order_id=item.id;
 end if;
 return jsonb_build_object('cents',item.cents,'status',item.status,'product',item.product);
end $$;

create function public.shop_guest(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item agenda_private.shop_orders; card agenda_private.invitations; person agenda_private.invite_guests;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 select * into item from agenda_private.shop_orders where share=(input->>'share')::uuid and active and status='paid' for update;
 if not found then raise sqlstate 'PT404';end if;
 select * into strict card from agenda_private.invitations where order_id=item.id;
 if input->>'action'='rsvp' then
    if card.starts_at+interval '12 hours'<now() then raise sqlstate 'PT409';end if;
    if (select count(*) from agenda_private.invite_guests where order_id=item.id)>=1000 and not exists(select from agenda_private.invite_guests where order_id=item.id and guest=(input->>'guest')::uuid) then raise sqlstate 'PT429';end if;
    insert into agenda_private.invite_guests(order_id,guest,name,attending)
     values(item.id,(input->>'guest')::uuid,input->>'name',(input->>'attending')::boolean)
     on conflict(order_id,guest) do update set name=excluded.name,attending=excluded.attending
      where agenda_private.invite_guests.checked_at is null;
    if not found then raise sqlstate 'PT409';end if;
 elsif input->>'action'<>'view' then raise sqlstate 'PT422';end if;
 select * into person from agenda_private.invite_guests where order_id=item.id and guest=(input->>'guest')::uuid;
 return jsonb_build_object('design',case when input->>'action'='view' then card.design end,
   'closed',card.starts_at+interval '12 hours'<now(),'premium',item.product='premium',
   'answer',case when person.guest is not null then jsonb_build_object('name',person.name,'attending',person.attending,
   'entered',person.checked_at is not null,'code',case when item.product='premium' and person.attending then person.code end) end);
end $$;
revoke all on function public.shop_member(jsonb),public.shop_gateway(jsonb),public.shop_guest(jsonb) from public,anon,authenticated;
grant execute on function public.shop_member(jsonb) to authenticated;
grant execute on function public.shop_guest(jsonb),public.shop_gateway(jsonb) to anon;
notify pgrst,'reload schema';
commit;
