begin;
set local lock_timeout='5s';

alter table agenda_private.shop_orders
 drop constraint shop_orders_product_check, drop constraint shop_orders_check,
 add constraint shop_orders_product_check check(product in ('standard','premium','event','business','poster','menu','profile','booking')),
 add constraint shop_order_price check(cents=case product
  when 'standard' then 999 when 'premium' then 1999 when 'event' then 1000 when 'business' then 1500
  when 'poster' then 700 when 'menu' then 1900 when 'profile' then 2900 when 'booking' then 3900 end);
create unique index shop_poster_once on agenda_private.shop_orders(owner_id,target) where status='paid' and product='poster';

-- El contenido de un pedido pendiente está separado de la versión pública.
create table agenda_private.service_payload (
 order_id uuid primary key references agenda_private.shop_orders(id) on delete cascade,
 config jsonb not null check(jsonb_typeof(config)='object' and octet_length(config::text)<=65000)
);
create table agenda_private.service_pages (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id),
 product text not null check(product in ('menu','profile','booking')),
 target text not null,
 title text not null,
 config jsonb not null,
 active boolean not null default true,
 expires_at timestamptz not null,
 unique(owner_id,product,target)
);
create table agenda_private.service_visits (
 page_id uuid references agenda_private.service_pages(id) on delete cascade,
 day date not null,
 views integer not null default 0,
 clicks integer not null default 0,
 primary key(page_id,day)
);
create table agenda_private.service_bookings (
 id uuid primary key default gen_random_uuid(),
 page_id uuid not null references agenda_private.service_pages(id),
 seat_time timestamp not null,
 guests int not null check(guests between 1 and 20),
 name text not null check(length(name) between 2 and 80),
 phone text not null check(phone~'^5939[0-9]{8}$'),
 status text not null default 'confirmed' check(status in ('confirmed','attended','cancelled')),
 created_at timestamptz not null default now()
);
create index service_bookings_time on agenda_private.service_bookings(page_id,seat_time);
create unique index service_bookings_once on agenda_private.service_bookings(page_id,seat_time,phone) where status<>'cancelled';
alter table agenda_private.service_payload enable row level security;
alter table agenda_private.service_pages enable row level security;
alter table agenda_private.service_visits enable row level security;
alter table agenda_private.service_bookings enable row level security;
revoke all on agenda_private.service_payload,agenda_private.service_pages,agenda_private.service_visits,agenda_private.service_bookings from public,anon,authenticated;

create view agenda_private.live_pages as
 select p.* from agenda_private.service_pages p where p.active and p.expires_at>now()
 and (p.product='profile' or exists(select from agenda_private.shop_spaces b
  where b.product='business' and b.owner_id=p.owner_id and b.target=p.target));
revoke all on agenda_private.live_pages from public,anon,authenticated;

create function agenda_private.upcoming(actor uuid) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('slug',s.target,'name',s.title,'at',s.cutoff,'venue',e.location_name) order by s.cutoff),'[]')
 from agenda_private.shop_spaces s join public.events e on e.slug=s.target where s.product='event' and s.owner_id=actor
$$;
revoke all on function agenda_private.upcoming(uuid) from public,anon,authenticated;

create function public.service_member(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=agenda_private.organizer();
 op text:=input->>'action';
 sku text:=input->>'product';
 dest text:=input->>'target';
 cfg jsonb:=input->'config';
 label text;
 amount int;
 item agenda_private.shop_orders;
 page agenda_private.service_pages;
begin
 if op='poster' then
    select p.config into cfg from agenda_private.service_payload p join agenda_private.shop_orders o on o.id=p.order_id
      where o.id=(input->>'id')::uuid and o.owner_id=actor and o.product='poster' and o.status='paid';
    if not found then raise sqlstate 'PT404';end if;
    return cfg;
 elsif op='desk' then
    return jsonb_build_object('events',agenda_private.upcoming(actor),
    'drafts',coalesce((select jsonb_object_agg(o.target,p.config)
       from agenda_private.shop_orders o join agenda_private.service_payload p on p.order_id=o.id
       where o.owner_id=actor and o.status='pending' and o.product in ('booking','menu','profile')),'{}'),
    'pages',coalesce((select jsonb_agg(to_jsonb(p)-'owner_id'||jsonb_build_object(
       'stats', (select jsonb_build_object('views',coalesce(sum(views),0),'clicks',coalesce(sum(clicks),0))
        from agenda_private.service_visits v where v.page_id=p.id and v.day>=(timezone('America/Guayaquil',now())::date-29)),
       'bookings',coalesce((select jsonb_agg(to_jsonb(b)-'page_id' order by seat_time)
           from agenda_private.service_bookings b where b.page_id=p.id),'[]')))
     from agenda_private.service_pages p where p.owner_id=actor),'[]'));
 end if;
 if not agenda_private.verified(actor) then raise sqlstate 'PT403';end if;
 if op='create' then
    perform pg_advisory_xact_lock(hashtextextended(actor::text,62));
    update agenda_private.shop_orders set status='failed' where owner_id=actor and status='creating'
     and product in ('poster','profile','menu','booking') and created_at<now()-interval '2 minutes';
    if sku='poster' then
      if dest!~'^[a-f0-9]{64}$' or coalesce(cfg#>>'{entry,name}','')='' then raise sqlstate 'PT422';end if;
      label:=cfg#>>'{entry,name}';amount:=700;
    elsif sku in ('menu','booking','profile') then
      if sku='profile' then
         dest:='organizador';label:=cfg->>'name';amount:=2900;
      else
         select title into label from agenda_private.shop_spaces where owner_id=actor and product='business' and target=dest;
         if not found then raise sqlstate 'PT422';end if;
         amount:=case sku when 'menu' then 1900 else 3900 end;
      end if;
      select * into page from agenda_private.service_pages where owner_id=actor and product=sku and target=dest for update;
      if found and page.expires_at>now()+interval '7 days' then raise sqlstate 'PT409';end if;
    else raise sqlstate 'PT422';end if;
    dest:=sku||':'||dest;
    select * into item from agenda_private.shop_orders where owner_id=actor and product=sku and target=dest
      and (status in ('pending','creating') or (sku='poster' and status='paid'));
    if found then
      if item.status='creating' or not exists(select from agenda_private.service_payload where order_id=item.id and config=cfg)
       then raise sqlstate 'PT409';end if;
      return to_jsonb(item);
    end if;
    if (select count(*) from agenda_private.shop_orders where owner_id=actor and created_at>now()-interval '1 hour')>=12 then raise sqlstate 'PT429';end if;
    insert into agenda_private.shop_orders(owner_id,product,target,title,cents) values(actor,sku,dest,label,amount) returning * into item;
    insert into agenda_private.service_payload values(item.id,cfg);
    return to_jsonb(item);
 end if;

 select * into page from agenda_private.service_pages where id=(input->>'id')::uuid and owner_id=actor for update;
 if not found then raise sqlstate 'PT404';end if;
 if op='save' and page.product=sku and page.expires_at>now() then
   if exists(select from agenda_private.shop_orders where owner_id=actor and target=sku||':'||page.target and status in ('creating','pending')) then raise sqlstate 'PT409';end if;
   update agenda_private.service_pages set config=cfg,title=case when sku='profile' then cfg->>'name' else title end where id=page.id;
 elsif op='pause' then
   update agenda_private.service_pages set active=(input->>'active')::boolean where id=page.id;
 elsif op='status' and page.product='booking' then
   update agenda_private.service_bookings set status=input->>'status' where id=(input->>'booking')::uuid and page_id=page.id and status='confirmed'
    and (input->>'status'='cancelled' or (input->>'status'='attended' and seat_time<=timezone('America/Guayaquil',now())+interval '1 hour'));
   if not found then raise sqlstate 'PT409';end if;
 elsif op='remove' and page.product='booking' then
   delete from agenda_private.service_bookings where id=(input->>'booking')::uuid and page_id=page.id
    and (status<>'confirmed' or seat_time<timezone('America/Guayaquil',now()));
   if not found then raise sqlstate 'PT409';end if;
 else raise sqlstate 'PT409';end if;
 return jsonb_build_object('ok',true);
end $$;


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
   if item.product in ('event','business') then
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

create function public.service_public(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 op text:=input->>'action';
 page agenda_private.service_pages;
 local_time timestamp:=timezone('America/Guayaquil',now());
 slot_time timestamp;
 occupied int;
 party int;
 receipt uuid;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 if op='links' then
   return coalesce((select jsonb_agg(jsonb_build_object('target',target,'product',product,'id',id)) from agenda_private.live_pages where product in ('booking','menu')),'[]');
 elsif op='cancel' then
   update agenda_private.service_bookings set status='cancelled' where id=(input->>'booking')::uuid
    and page_id=(input->>'id')::uuid and seat_time>local_time and status='confirmed';
   if not found then raise sqlstate 'PT409';end if;
   return jsonb_build_object('ok',true);
 end if;
 if op='book' then
   -- Serializa la lectura de disponibilidad y la inserción por local.
   perform 1 from agenda_private.service_pages where id=(input->>'id')::uuid for update;
 end if;
 select * into page from agenda_private.live_pages where id=(input->>'id')::uuid;
 if not found then raise sqlstate 'PT404';end if;
 if op='read' then
  return jsonb_build_object('id',page.id,'title',page.title,'config',page.config,'product',page.product,
   'expires_at',page.expires_at,
   'related',(select id from agenda_private.live_pages alt where alt.owner_id=page.owner_id and alt.target=page.target
      and alt.product=case page.product when 'booking' then 'menu' when 'menu' then 'booking' end),
   'events',case when page.product='profile' then agenda_private.upcoming(page.owner_id) else '[]'::jsonb end,
   'used',coalesce((select jsonb_object_agg(to_char(seat_time,'YYYY-MM-DD"T"HH24:MI'),n)
    from (select seat_time,sum(guests) as n from agenda_private.service_bookings
      where page_id=page.id and status<>'cancelled' and seat_time>local_time group by seat_time) slots),'{}'));
 elsif op in ('visit','click') and page.product='profile' then
   insert into agenda_private.service_visits as v(page_id,day,views,clicks)
   values(page.id,local_time::date,(op='visit')::int,(op='click')::int)
   on conflict(page_id,day) do update set views=v.views+excluded.views,clicks=v.clicks+excluded.clicks;
   return jsonb_build_object('ok',true);
 elsif op='book' and page.product='booking' then
    slot_time:=(input->>'at')::timestamp;
    party:=(input->>'guests')::int;
    if slot_time<=local_time+interval '15 minutes' or slot_time>=timezone('America/Guayaquil',page.expires_at)
       or party not between 1 and 20 or slot_time<>date_trunc('minute',slot_time)
       or not (page.config->'days' @> jsonb_build_array(extract(isodow from slot_time)::int))
       or not (page.config->'times' ? to_char(slot_time,'HH24:MI'))
       or (page.config->'closed' ? to_char(slot_time,'YYYY-MM-DD'))
       then raise sqlstate 'PT422';end if;
    select coalesce(sum(guests),0) into occupied from agenda_private.service_bookings
      where page_id=page.id and seat_time=slot_time and status<>'cancelled';
    if party+occupied>coalesce((page.config->>'capacity')::int,0) then raise sqlstate 'PT409';end if;
    if (select count(*) from agenda_private.service_bookings where page_id=page.id and phone=input->>'phone' and seat_time>local_time and status='confirmed')>=3 then raise sqlstate 'PT429';end if;
    insert into agenda_private.service_bookings(page_id,seat_time,guests,name,phone)
      values(page.id,slot_time,party,input->>'name',input->>'phone') on conflict do nothing returning id into receipt;
    if not found then raise sqlstate 'PT409';end if;
    return jsonb_build_object('receipt',receipt);
 else raise sqlstate 'PT422';end if;
end $$;
revoke all on function public.service_member(jsonb),public.service_public(jsonb) from public,anon,authenticated;
grant execute on function public.service_member(jsonb) to authenticated;
grant execute on function public.service_public(jsonb) to anon;
notify pgrst,'reload schema';
commit;
