begin;
create table agenda_private.weekly_orders(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  reference text unique not null default ('gye-'||replace(gen_random_uuid()::text,'-','')),
  fingerprint text not null,
  poster jsonb not null check(jsonb_array_length(poster->'entries') between 1 and 4),
  cents int not null default 1500 check(cents=1500),
  status text not null default 'creating' check(status in ('creating','pending','paid','failed')),
  checkout_url text,
  transaction_id bigint unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_once boolean not null default false,
  check ((status='paid')=(paid_at is not null and transaction_id is not null))
);
create index weekly_owner on agenda_private.weekly_orders(owner_id,created_at desc);
create unique index weekly_active on agenda_private.weekly_orders(owner_id,fingerprint) where status<>'failed';
create table agenda_private.weekly_proposals(
  venue text primary key check(length(venue) between 2 and 160),
  stage text not null check(stage in ('sent','interested','declined')),
  note text not null check(length(note)<=240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table agenda_private.weekly_orders enable row level security;
alter table agenda_private.weekly_proposals enable row level security;
revoke all on agenda_private.weekly_orders,agenda_private.weekly_proposals from public,anon,authenticated;

-- Solo se invoca desde el servidor con la sesión del titular y la clave de agenda.
create function public.weekly_member(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=agenda_private.organizer();
 op text:=input->>'action';
 item agenda_private.weekly_orders;
 row_before jsonb;
 row_after jsonb;
begin
 if op='mine' then
   return jsonb_build_object('verified',agenda_private.verified(actor),'orders',coalesce((
    select jsonb_agg(to_jsonb(w)-'owner_id'-'checkout_url'-'transaction_id'-'fingerprint' order by created_at desc)
    from agenda_private.weekly_orders w where w.owner_id=actor and w.status<>'creating'
   ),'[]'));
 elsif op in ('desk','proposal') then
   if not exists(select 1 from agenda_private.editors where user_id=actor) then raise insufficient_privilege;end if;
   if op='proposal' then
    insert into agenda_private.weekly_proposals(venue,stage,note) values(input->>'venue',input->>'stage',input->>'note')
     on conflict(venue) do update set stage=excluded.stage,note=excluded.note,updated_at=now();
   end if;
   return jsonb_build_object(
     'proposals',coalesce((select jsonb_agg(to_jsonb(p) order by p.updated_at desc) from agenda_private.weekly_proposals p),'[]'),
     'orders',coalesce((select jsonb_agg(jsonb_build_object('venue',o.poster#>>'{entries,0,venue}','email',u.email,
       'reference',o.reference,'status',o.status,'cents',o.cents,'created_at',o.created_at,'paid_at',o.paid_at,'updated_once',o.updated_once) order by o.created_at desc)
      from agenda_private.weekly_orders o join auth.users u on u.id=o.owner_id where o.status<>'creating' and o.created_at>=now()-interval '90 days'),'[]'));
 elsif op='create' then
   if not agenda_private.verified(actor) then raise sqlstate 'PT403';end if;
   perform pg_advisory_xact_lock(hashtextextended(actor::text,45));
   update agenda_private.weekly_orders set status='failed' where owner_id=actor and status='creating' and created_at<now()-interval '2 minutes';
   select * into item from agenda_private.weekly_orders where owner_id=actor and fingerprint=input->>'fingerprint' and status<>'failed';
   if found then
     if item.status='creating' or (item.status='pending' and item.poster<>input->'poster') then raise sqlstate 'PT409';end if;
     return to_jsonb(item);
   end if;
   if (select count(*) from agenda_private.weekly_orders where owner_id=actor and created_at>now()-interval '1 hour')>=12 then raise sqlstate 'PT429';end if;
   insert into agenda_private.weekly_orders(owner_id,fingerprint,poster)
    values(actor,input->>'fingerprint',input->'poster') returning * into item;
   return to_jsonb(item);
 end if;
 select * into item from agenda_private.weekly_orders where id=(input->>'id')::uuid and owner_id=actor for update;
 if not found then raise sqlstate 'PT404';end if;
 if op='get' then return to_jsonb(item);end if;
 if op='ready' and item.status='creating' then
   update agenda_private.weekly_orders set status='pending',checkout_url=input->>'url'
     where id=item.id and input->>'url' like 'https://%' returning * into item;
   if not found then raise sqlstate 'PT422';end if;
 elsif op='abort' and item.status='creating' then
   update agenda_private.weekly_orders set status='failed' where id=item.id returning * into item;
 elsif op='correct' and item.status='paid' and not item.updated_once then
   -- Se conserva la instantánea original salvo la hora de las funciones futuras.
   if input#>>'{poster,style}' is distinct from item.poster->>'style'
     or jsonb_array_length(input#>'{poster,entries}') is distinct from jsonb_array_length(item.poster->'entries')
     or input->'poster'=item.poster then raise sqlstate 'PT422';end if;
   for row_before in select value from jsonb_array_elements(item.poster->'entries') loop
    select value into row_after from jsonb_array_elements(input#>'{poster,entries}') where value->>'key'=row_before->>'key';
    if row_after is null or (row_after-'at')<>(row_before-'at') or row_after->>'at' is null
       or left(row_after->>'at',11)<>left(row_before->>'at',11)
       or (row_before->>'at'<>row_after->>'at' and least((row_after->>'at')::timestamp,(row_before->>'at')::timestamp)<=timezone('America/Guayaquil',now()))
      then raise sqlstate 'PT422';end if;
   end loop;
   update agenda_private.weekly_orders set poster=input->'poster',updated_once=true where id=item.id returning * into item;
 else raise sqlstate 'PT409';end if;
 return to_jsonb(item);
end $$;
-- El retorno de PayPhone puede llegar sin la cookie del comprador. Nunca entrega el archivo.
create function public.weekly_gateway(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item agenda_private.weekly_orders;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 select * into item from agenda_private.weekly_orders where reference=input->>'reference' for update;
 if not found or item.status='creating' then raise sqlstate 'PT404';end if;
 if item.status='pending' and input->>'action'='paid' then
   if (input->>'amount')::int is distinct from item.cents or input->>'currency' is distinct from 'USD'
      or coalesce((input->>'transactionId')::bigint,0)<=0 then raise sqlstate 'PT422';end if;
   update agenda_private.weekly_orders set status='paid',paid_at=now(),checkout_url=null,transaction_id=(input->>'transactionId')::bigint
     where id=item.id returning * into item;
 -- Se espera también el margen de confirmación antes de descartar un enlace sin transacción.
 elsif item.status='pending' and (input->>'action'='failed' or
    (input->>'action'='empty' and item.created_at<now()-interval '15 minutes')) then
   update agenda_private.weekly_orders set status='failed',checkout_url=null where id=item.id returning * into item;
 end if;
 return jsonb_build_object('id',item.id,'status',item.status);
end $$;
revoke all on function public.weekly_member(jsonb),public.weekly_gateway(jsonb) from public,anon,authenticated;
grant execute on function public.weekly_member(jsonb) to authenticated;
grant execute on function public.weekly_gateway(jsonb) to anon;
notify pgrst,'reload schema';
commit;
