begin;

-- Un correo de registro no acredita la identidad de un miembro del equipo.
create table agenda_private.ticket_team (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table agenda_private.ticket_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null references public.events(slug) on delete cascade,
  event_name text not null,
  event_place text,
  starts_at timestamp not null,
  sector text not null check (length(sector) between 2 and 60),
  quantity integer not null check (quantity between 1 and 20),
  cents integer not null check (cents between 1 and 9999999),
  name text not null check (length(name) between 2 and 70),
  phone text not null check (phone ~ '^5939[0-9]{8}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected','closed','sold')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz
);
create index ticket_requests_event on agenda_private.ticket_requests(slug,starts_at);
create index ticket_requests_contact on agenda_private.ticket_requests(phone,created_at);
create table agenda_private.ticket_inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  offer_id uuid not null references agenda_private.ticket_requests(id) on delete cascade,
  name text not null check (length(name) between 2 and 70),
  phone text not null check (phone ~ '^5939[0-9]{8}$'),
  quantity integer not null check (quantity between 1 and 20),
  handled boolean not null default false
);
create index ticket_inquiries_offer on agenda_private.ticket_inquiries(offer_id);
create index ticket_inquiries_contact on agenda_private.ticket_inquiries(phone,created_at);

alter table agenda_private.ticket_team enable row level security;
alter table agenda_private.ticket_requests enable row level security;
alter table agenda_private.ticket_inquiries enable row level security;
revoke all on agenda_private.ticket_team, agenda_private.ticket_requests,
  agenda_private.ticket_inquiries from public, anon, authenticated;

-- Misma convención que normalizeTicket para las funciones de Meet2Go.
-- Un cambio de fecha, nombre o recinto deja el anuncio fuera de circulación.
create function agenda_private.ticket_current(e public.events, t timestamp)
returns boolean language sql stable set search_path = '' as $$
  select t > timezone('America/Guayaquil', now())
    and e.sale_status in ('available','unknown','sold_out')
    and coalesce(bool_or(s = to_char(t, 'YYYY-MM-DD"T"HH24:MI:SS')), t = e.start_at)
    and not coalesce(bool_and(coalesce(ticket->>'price','') ~ '^0([.]0+)?$'),false)
  from (
    select ticket, coalesce(ticket->>'session',
      substring(ticket->>'name' from '_(20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2})$')) as s
    from jsonb_array_elements(case when jsonb_typeof(e.tickets::jsonb)='array' then e.tickets::jsonb else '[]'::jsonb end) ticket
  ) times
$$;
create view agenda_private.current_tickets as
  select r.id, r.slug, r.starts_at, r.sector, r.quantity, r.cents, r.status
  from agenda_private.ticket_requests r join public.events e on e.slug=r.slug
  where r.event_name=e.name and r.event_place is not distinct from e.location_name
    and agenda_private.ticket_current(e,r.starts_at);
revoke all on agenda_private.current_tickets from public,anon,authenticated;

-- Proyección pública explícita. Nunca devolver la fila del vendedor.
create function public.ticket_offers() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(t) - 'status' order by starts_at,cents,id),'[]'::jsonb)
    from agenda_private.current_tickets t where status='approved'
$$;

create function public.submit_ticket(input jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  item uuid;
  contact text := input->>'phone';
  qty integer := (input->>'quantity')::integer;
  showtime timestamp;
  event public.events;
begin
  if not agenda_private.is_writer() then raise insufficient_privilege; end if;
  if input->'consent' is distinct from 'true'::jsonb then raise sqlstate 'PT422'; end if;
  perform pg_advisory_xact_lock(hashtextextended(contact, 3));
  if (select count(*) from agenda_private.ticket_requests where phone=contact and created_at > now()-interval '1 hour')
   + (select count(*) from agenda_private.ticket_inquiries where phone=contact and created_at > now()-interval '1 hour') >= 10
    then raise sqlstate 'PT429'; end if;

  if input->>'action'='offer' then
    showtime := (input->>'starts_at')::timestamp;
    select * into event from public.events where slug=input->>'slug' for share;
    if not found or agenda_private.ticket_current(event,showtime) is not true
      then raise sqlstate 'PT422'; end if;
    if exists(select 1 from agenda_private.ticket_requests where phone=contact
      and slug=event.slug and starts_at=showtime and lower(sector)=lower(input->>'sector')
      and created_at>now()-interval '5 minutes') then raise sqlstate 'PT409'; end if;
    insert into agenda_private.ticket_requests(slug,event_name,event_place,starts_at,sector,quantity,cents,name,phone)
      values(event.slug,event.name,event.location_name,showtime,input->>'sector',qty,
        (input->>'price')::integer,input->>'name',contact) returning id into item;
  elsif input->>'action'='inquire' then
    item := (input->>'id')::uuid;
    perform 1 from agenda_private.ticket_requests where id=item for update;
    if not exists(select 1 from agenda_private.current_tickets where id=item and status='approved' and quantity>=qty)
      then raise sqlstate 'PT422'; end if;
    if exists(select 1 from agenda_private.ticket_inquiries where phone=contact and offer_id=item
      and created_at>now()-interval '5 minutes') then raise sqlstate 'PT409'; end if;
    insert into agenda_private.ticket_inquiries(offer_id,name,phone,quantity)
      values(item,input->>'name',contact,qty) returning id into item;
  else raise sqlstate 'PT422';
  end if;
  return item;
end $$;

create function agenda_private.ticket_reviewer() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := agenda_private.organizer();
begin
  if not exists(select 1 from agenda_private.ticket_team where user_id=actor)
    then raise insufficient_privilege; end if;
  return actor;
end $$;

create function public.ticket_inbox() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform agenda_private.ticket_reviewer();
  return coalesce((select jsonb_agg(
    (to_jsonb(r) - 'reviewed_by') || jsonb_build_object('current', c.id is not null,
    'inquiries', coalesce((select jsonb_agg(to_jsonb(i) order by handled,created_at desc)
      from agenda_private.ticket_inquiries i where i.offer_id=r.id),'[]'::jsonb))
    order by r.created_at desc)
    from agenda_private.ticket_requests r left join agenda_private.current_tickets c on c.id=r.id
    where r.starts_at > timezone('America/Guayaquil',now()) - interval '7 days'
      or exists(select 1 from agenda_private.ticket_inquiries i where i.offer_id=r.id and not i.handled)
  ),'[]'::jsonb);
end $$;

create function public.review_ticket(input jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := agenda_private.ticket_reviewer();
  item uuid := (input->>'id')::uuid;
  op text := input->>'action';
  left_over integer := (input->>'remaining')::integer;
begin
  if op='handled' then
    update agenda_private.ticket_inquiries set handled=true where id=item and not handled;
  elsif op in ('approve','reject') then
    update agenda_private.ticket_requests set status=case when op='approve' then 'approved' else 'rejected' end,
      reviewed_by=actor,reviewed_at=now()
      where id=item and status='pending'
        and (op='reject' or exists(select 1 from agenda_private.current_tickets where id=item));
  elsif op='close' then
    update agenda_private.ticket_requests set status='closed' where id=item and status='approved';
  elsif op='sell' then
    update agenda_private.ticket_requests set status=case when left_over=0 then 'sold' else 'approved' end,
      quantity=case when left_over=0 then quantity else left_over end
      where id=item and status='approved' and quantity=(input->>'expected')::integer
        and left_over>=0 and left_over<quantity;
  else raise sqlstate 'PT422';
  end if;
  if not found then raise sqlstate 'PT409'; end if;
end $$;

revoke all on function agenda_private.ticket_current(public.events,timestamp),
  agenda_private.ticket_reviewer(), public.ticket_offers(), public.submit_ticket(jsonb),
  public.ticket_inbox(), public.review_ticket(jsonb) from public, anon, authenticated;
grant execute on function public.ticket_offers(),public.submit_ticket(jsonb) to anon;
grant execute on function public.ticket_inbox(),public.review_ticket(jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
