begin;
alter table public.agenda_push add column weekly boolean not null default false, add column last_week date;
-- El crédito importado queda disponible sin descargar el cuerpo de cada ficha.
create function agenda_private.credit() returns trigger language plpgsql set search_path='' as $$
begin
 if new.slug not like 'org-%' and (new.information like 'Organiza %' or (tg_op='UPDATE' and old.information like 'Organiza %')) then
  new.organizer:=case when new.information like 'Organiza %' then left(split_part(substr(new.information,10),chr(10),1),120) end;
 end if;
 return new;
end $$;
create trigger city_credit before insert or update of information on public.events for each row execute function agenda_private.credit();
update public.events set organizer=left(split_part(substr(information,10),chr(10),1),120)
 where information like 'Organiza %' and slug not like 'org-%' and organizer is null and visible_until>=timezone('America/Guayaquil',now());
create table agenda_private.editors(user_id uuid primary key references auth.users(id));
create table agenda_private.confirmed(user_id uuid primary key references auth.users(id) on delete cascade,email text not null);
create table agenda_private.inbox(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('event','report','business','campaign')),
 owner_id uuid references auth.users(id), target text not null, details jsonb not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected','replaced','closed')),
 reason text, reviewer uuid references auth.users(id), created_at timestamptz default now(), decided_at timestamptz, expires_at timestamptz);
create index city_pending on agenda_private.inbox(status,created_at);
create index city_owner on agenda_private.inbox(owner_id,target,created_at);
create table agenda_private.pins(venue text primary key,details jsonb not null);
create table agenda_private.hidden(slug text primary key references public.events(slug),author uuid not null, reason text not null, created_at timestamptz default now());
create table agenda_private.decisions(id bigint generated always as identity primary key,actor uuid,action text,target text,note text,created_at timestamptz default now());
create table agenda_private.ballots(id uuid primary key default gen_random_uuid(),plan jsonb not null,created_at timestamptz default now());
create table agenda_private.votes(ballot uuid references agenda_private.ballots on delete cascade,voter text,choice int,primary key(ballot,voter));
create table agenda_private.saves(visitor text,item text,created_at timestamptz default now(),primary key(visitor,item));
create index city_week on agenda_private.saves(created_at);
create table agenda_private.cinema(name text primary key,shows jsonb not null,updated_at timestamptz default now());
create table agenda_private.commissions(id bigint generated always as identity primary key,offer uuid,units int,subtotal int,rate numeric,created_at timestamptz default now());
revoke all on all tables in schema agenda_private from public,anon,authenticated;

-- Ocultar una ficha también la retira de la API pública aunque vuelva a importarse.
create function agenda_private.visible(item text) returns boolean language sql stable security definer set search_path='' as $$
 select not exists(select from agenda_private.hidden where slug=item)
$$;
revoke all on function agenda_private.visible(text) from public;
grant execute on function agenda_private.visible(text) to anon,authenticated;
alter policy agenda_read on public.events using ((sale_status<>'inactive' and agenda_private.visible(slug)) or (select agenda_private.is_writer()));
create or replace function agenda_private.ticket_current(e public.events, t timestamp)
returns boolean language sql stable set search_path = '' as $$
  select t > timezone('America/Guayaquil', now())
    and agenda_private.visible(e.slug) and e.sale_status in ('available','unknown','sold_out')
    and coalesce(bool_or(s = to_char(t, 'YYYY-MM-DD"T"HH24:MI:SS')), t = e.start_at)
    and not coalesce(bool_and(coalesce(ticket->>'price','') ~ '^0([.]0+)?$'),false)
  from (
    select ticket, coalesce(ticket->>'session',
      substring(ticket->>'name' from '_(20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2})$')) as s
    from jsonb_array_elements(case when jsonb_typeof(e.tickets::jsonb)='array' then e.tickets::jsonb else '[]'::jsonb end) ticket
  ) times
$$;

create or replace function agenda_private.image_access(key text, op text) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists (select 1 from agenda_private.event_images i
 left join agenda_private.organizer_events e on i.event_id=e.id
 where i.filename=key and case op
 when 'read' then i.owner_id=auth.uid() or (e.published and not i.removed and agenda_private.visible(e.slug) and key=any(e.images))
 or (exists(select from agenda_private.editors where user_id=auth.uid()) and exists(select from agenda_private.inbox where kind='event' and status='pending' and (details->'images') ? key))
 when 'insert' then i.owner_id=auth.uid() and not i.removed and i.event_id is null and i.created_at>now()-interval '5 minutes'
 when 'delete' then i.owner_id=auth.uid() and i.removed else false end)
$$;

-- Conservar la lógica original de versiones, cupos, fotos y publicación. Solo las
-- funciones privadas pueden indicar el dueño de una versión aprobada.
create function agenda_private.apply_event(actor uuid,
  event_key uuid, expected_version integer, operation text,
  content jsonb, photos text[], slug_base text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare

  item agenda_private.organizer_events;
  starts timestamp;
  ends timestamp;
  urls text[];
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 1));
  select * into item from agenda_private.organizer_events
    where id = event_key and owner_id = actor for update;
  if not found then
    if expected_version <> 0 or operation = 'unpublish' then raise sqlstate 'PT404'; end if;
    if (select count(*) from agenda_private.organizer_events
        where owner_id = actor and updated_at > now() - interval '1 hour') >= 20 then
      raise sqlstate 'PT429';
    end if;
    insert into agenda_private.organizer_events(id,owner_id,slug,fields,version)
      values(event_key, actor, 'org-' || slug_base || '-' || left(event_key::text,8), content, 0)
      on conflict do nothing returning * into item;
    if not found then raise sqlstate 'PT409'; end if;
  end if;
  if item.version <> expected_version or (item.published and operation = 'draft') then
    raise sqlstate 'PT409';
  end if;

  if operation = 'unpublish' then
    update public.events set sale_status='inactive',last_updated=now()
      where source_id = 'org-' || event_key::text and slug = item.slug;
  elsif operation in ('draft','publish') then
    if photos is null or cardinality(photos) > 5 or cardinality(photos) <> (
      select count(*) from agenda_private.event_images i
      join storage.objects o on o.name = i.filename and o.bucket_id='agenda-afiches'
      where i.filename = any(photos) and i.owner_id = actor and not i.removed
        and (i.event_id is null or i.event_id = item.id)
    ) then raise sqlstate 'PT422'; end if;

    update agenda_private.event_images set removed=true
      where event_id=item.id and not (filename = any(photos)) and not removed;
    update agenda_private.event_images set event_id=item.id
      where owner_id=actor and filename = any(photos);
    item.fields := content;
    item.images := photos;
    if operation = 'publish' then
      starts := (content->>'start')::timestamp;
      ends := coalesce(nullif(content->>'end','')::timestamp,starts);
      if starts is null or ends < starts or nullif(content->>'name','') is null
          or nullif(content->>'location','') is null then raise sqlstate 'PT422'; end if;
      urls := array(select '/api/afiches/' || p from unnest(photos) p);
      insert into public.events as original(
        source_id,slug,name,description,category,organizer,location_name,
        start_at,start_date,start_time,end_at,end_date,end_time,url,tickets,
        cover_image,gallery,sale_status,last_updated
      ) values (
        'org-' || event_key::text,item.slug,content->>'name',content->>'description',
        content->>'category',content->>'organizer',content->>'location',
        starts,starts::date,starts::time,ends,ends::date,ends::time,content->>'url',
        case when nullif(content->>'price','') is not null then
          jsonb_build_array(jsonb_build_object('title','General','description','','price',(content->>'price')::numeric))
        end, coalesce(urls[1],''),urls[2:], 'available',now()
      ) on conflict (slug) do update set
        name=excluded.name, description=excluded.description, category=excluded.category,
        organizer=excluded.organizer, location_name=excluded.location_name, url=excluded.url,
        start_at=excluded.start_at, start_date=excluded.start_date, start_time=excluded.start_time,
        end_at=excluded.end_at, end_date=excluded.end_date, end_time=excluded.end_time,
        tickets=excluded.tickets, cover_image=excluded.cover_image, gallery=excluded.gallery,
        sale_status=excluded.sale_status, last_updated=excluded.last_updated
      where original.source_id=excluded.source_id;
      if not found then raise sqlstate 'PT409'; end if;
    end if;
  else raise sqlstate 'PT422';
  end if;

  update agenda_private.organizer_events
    set fields=item.fields, images=item.images, published=(operation='publish'),
        version=version+1, updated_at=now()
    where id=item.id and owner_id=actor returning * into item;
  return to_jsonb(item) - 'owner_id' - 'updated_at';
end $$;


revoke all on function agenda_private.apply_event(uuid,uuid,integer,text,jsonb,text[],text) from public,anon,authenticated;
create function agenda_private.verified(actor uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from agenda_private.confirmed c join auth.users u on u.id=c.user_id and c.email=u.email where u.id=actor)
$$;
revoke all on function agenda_private.verified(uuid) from public,anon,authenticated;
create or replace function public.save_my_event(event_key uuid,expected_version integer,operation text,content jsonb,photos text[],slug_base text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=agenda_private.organizer(); saved jsonb; current_item agenda_private.organizer_events;
begin
 perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
 select * into current_item from agenda_private.organizer_events where id=event_key and owner_id=actor for update;
 if expected_version>0 and not found then raise sqlstate 'PT404'; end if;
 if operation='publish' and not agenda_private.verified(actor) then raise sqlstate 'PT403'; end if;
 update agenda_private.inbox set status='replaced',decided_at=now() where kind='event' and owner_id=actor and target=event_key::text and status='pending';
 if operation='publish' and current_item.published then
  if current_item.version<>expected_version then raise sqlstate 'PT409'; end if;
  if photos is null or cardinality(photos)>5 or cardinality(photos)<>(select count(*) from agenda_private.event_images i join storage.objects o on o.name=i.filename and o.bucket_id='agenda-afiches' where i.filename=any(photos) and i.owner_id=actor and not i.removed and (i.event_id is null or i.event_id=event_key)) then raise sqlstate 'PT422'; end if;
  update agenda_private.event_images set event_id=event_key where filename=any(photos);
  update agenda_private.organizer_events set version=version+1,updated_at=now() where id=event_key returning * into current_item;
  saved:=to_jsonb(current_item)-'owner_id'-'updated_at';
 else
  saved:=agenda_private.apply_event(actor,event_key,expected_version,case when operation='publish' then 'draft' else operation end,content,photos,slug_base);
 end if;
 if operation='publish' then
  insert into agenda_private.inbox(kind,owner_id,target,details) values('event',actor,event_key::text,jsonb_build_object('fields',content,'images',photos,'version',saved->'version','slug',saved->>'slug'));
  saved:=saved||jsonb_build_object('review','pending','fields',content,'images',photos);
 end if;
 return saved;
end $$;
create or replace function public.my_events() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=agenda_private.organizer();
begin
 return coalesce((select jsonb_agg((to_jsonb(e)-'owner_id'-'updated_at')||
  case when q.status in ('pending','rejected') then q.details||jsonb_build_object('review',q.status,'reason',q.reason) else '{}'::jsonb end order by e.updated_at desc)
 from agenda_private.organizer_events e left join lateral(select * from agenda_private.inbox i where i.kind='event' and i.target=e.id::text and i.owner_id=actor and (i.details->>'version')::int=e.version order by created_at desc limit 1) q on true where e.owner_id=actor),'[]');
end $$;

create function public.city_public(input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=input->>'action'; who text:=input->>'visitor'; ref uuid; itinerary jsonb; choice int;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege; end if;
 if op='directory' then
  return jsonb_build_object(
   'pins',coalesce((select jsonb_object_agg(venue,details) from agenda_private.pins),'{}'),
   'businesses',coalesce((select jsonb_agg(jsonb_build_object('id',target,'data',details)) from agenda_private.inbox where kind='business' and status='approved'),'[]'),
   'ads',coalesce((select jsonb_agg(jsonb_build_object('target',target,'product',details->>'product','title',details->>'title')) from agenda_private.inbox where kind='campaign' and status='approved' and expires_at>now()),'[]'),
   'top',coalesce((select jsonb_object_agg(item,n) from (select item,count(*) n from agenda_private.saves where created_at>now()-interval '7 days' group by item having count(*)>=2 order by n desc limit 100) r),'{}'));
 elsif op='movies' then
  return coalesce((select jsonb_agg(shows) from agenda_private.cinema where updated_at>now()-interval '26 hours'),'[]');
 elsif op='cinema' then
  delete from agenda_private.ballots where created_at<now()-interval '30 days';
  delete from agenda_private.saves where created_at<now()-interval '8 days';
  insert into agenda_private.cinema(name,shows) select session->>'cinema',jsonb_agg(session) from jsonb_array_elements(input->'shows') session group by 1
   on conflict(name) do update set shows=excluded.shows,updated_at=now();
  return '{}';
 elsif op='save' then
  if (input->>'saved')::boolean then
   insert into agenda_private.saves values(who,input->>'item',now()) on conflict do nothing;
  else delete from agenda_private.saves where visitor=who and item=input->>'item'; end if;
  return '{}';
 elsif op='report' then
  insert into agenda_private.inbox(kind,target,details) values('report',input->>'target',input->'details') returning id into ref;
  return jsonb_build_object('id',ref);
 elsif op='create' then
  delete from agenda_private.ballots where created_at<now()-interval '30 days';
  delete from agenda_private.saves where created_at<now()-interval '8 days';
  insert into agenda_private.ballots(plan) values(input->'plan') returning id into ref;
  return jsonb_build_object('id',ref);
 elsif op in ('view','vote') then
  ref:=(input->>'id')::uuid;
  select plan into itinerary from agenda_private.ballots where id=ref and created_at>now()-interval '30 days';
  if not found then raise sqlstate 'PT404'; end if;
  if op='vote' then
   choice:=(input->>'choice')::int;
   if choice<0 or choice>=jsonb_array_length(itinerary->'stops') then raise sqlstate 'PT422'; end if;
   insert into agenda_private.votes values(ref,who,choice) on conflict(ballot,voter) do update set choice=excluded.choice;
  end if;
  return jsonb_build_object('plan',itinerary,'mine',(select v.choice from agenda_private.votes v where ballot=ref and voter=who),
   'votes',coalesce((select jsonb_object_agg(opt,n) from (select v.choice opt,count(*) n from agenda_private.votes v where v.ballot=ref group by v.choice) t),'{}'));
 else raise sqlstate 'PT422'; end if;
end $$;

create function public.city_member(input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=agenda_private.organizer(); op text:=input->>'action'; dest text:=input->>'target'; note text:=input->>'reason'; q agenda_private.inbox; key uuid; team boolean:=exists(select from agenda_private.editors where user_id=actor);
begin
 if op='confirmed' then
  insert into agenda_private.confirmed select id,email from auth.users where id=actor and email=input->>'email' on conflict(user_id) do update set email=excluded.email;
  if not found then raise sqlstate 'PT403'; end if;
  return '{}';
 elsif op='mine' then
  return jsonb_build_object('team',team,'verified',agenda_private.verified(actor),'rows',coalesce((select jsonb_agg(to_jsonb(i)-'owner_id'-'reviewer' order by created_at desc) from agenda_private.inbox i where owner_id=actor and kind in ('campaign','business') and status<>'replaced'),'[]'));
 elsif op in ('business','campaign') then
  if not agenda_private.verified(actor) then raise sqlstate 'PT403'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,2));
  if (select count(*) from agenda_private.inbox where owner_id=actor and created_at>now()-interval '1 hour')>=20 then raise sqlstate 'PT429'; end if;
  if op='campaign' and input->'details'->>'product' in ('premium','promo') and not exists(select from agenda_private.inbox where kind='business' and owner_id=actor and target=dest and status='approved') then raise insufficient_privilege;end if;
  if op='business' then
   if dest='' then dest:='negocio-'||gen_random_uuid()::text;
   elsif not exists(select from agenda_private.inbox where kind='business' and target=dest and owner_id=actor) then raise insufficient_privilege; end if;
   update agenda_private.inbox set status='replaced' where kind='business' and target=dest and status='pending';
  end if;
  insert into agenda_private.inbox(kind,target,owner_id,details) values(op,dest,actor,input->'details') returning id into key;
  return jsonb_build_object('id',key);
 elsif op='withdraw' then
  update agenda_private.inbox set status='closed',decided_at=now() where id=(input->>'id')::uuid and owner_id=actor and kind in ('business','campaign') and status in ('pending','approved');
  if not found then raise sqlstate 'PT409'; end if; return '{}';
 end if;
 if not team then raise insufficient_privilege; end if;
 if op='football' then
  insert into agenda_private.decisions(actor,action,target,note) values(actor,op,'ligapro','Actualización manual solicitada');
  return '{}';
 elsif op='desk' then
  return jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(i)||jsonb_build_object('contact',u.email) order by i.created_at desc) from agenda_private.inbox i left join auth.users u on u.id=i.owner_id where status in ('pending','approved') and (status='pending' or kind in ('campaign','business'))),'[]'),
   'pins',coalesce((select jsonb_object_agg(venue,details) from agenda_private.pins),'{}'),
   'contributors',coalesce((select jsonb_agg(jsonb_build_object('email',u.email,'verified',agenda_private.verified(u.id),
      'published',(select count(*) from agenda_private.organizer_events where owner_id=u.id and published),
      'pending',(select count(*) from agenda_private.inbox where owner_id=u.id and status='pending')) order by u.email)
    from auth.users u where exists(select from agenda_private.organizer_events where owner_id=u.id)
      or exists(select from agenda_private.inbox where owner_id=u.id)),'[]'),
   'hidden',coalesce((select jsonb_agg(to_jsonb(h)) from agenda_private.hidden h),'[]'),
   'runs',coalesce((select jsonb_agg(to_jsonb(r)) from (select distinct on(provider) * from public.agenda_runs order by provider,created_at desc) r),'[]'),
   'history',coalesce((select jsonb_agg(to_jsonb(d)) from (select * from agenda_private.decisions order by id desc limit 40) d),'[]'),
   'commissions',coalesce((select jsonb_agg(to_jsonb(c)) from (select * from agenda_private.commissions order by id desc limit 40) c),'[]'));
 end if;
 if nullif(trim(note),'') is null then raise sqlstate 'PT422'; end if;
 if op='pin' then
  insert into agenda_private.pins(venue,details) values(dest,input->'details')
   on conflict(venue) do update set details=excluded.details;
 elsif op='unpin' then
  delete from agenda_private.pins where venue=dest;
  if not found then raise sqlstate 'PT409';end if;
 elsif op in ('hide','restore') then
  if op='hide' then insert into agenda_private.hidden values(dest,actor,note,now()) on conflict do nothing;
  else delete from agenda_private.hidden where slug=dest; end if;
  if not found then raise sqlstate 'PT409'; end if;
 elsif op in ('approve','reject','close') then
  select * into q from agenda_private.inbox where id=(input->>'id')::uuid for update;
  if not found or q.status<>(case when op='close' then 'approved' else 'pending' end) then raise sqlstate 'PT409'; end if;
  dest:=q.target;
  if op='approve' then
   if q.kind='event' and (q.details->'fields'->>'start')::date<timezone('America/Guayaquil',now())::date then raise sqlstate 'PT409';end if;
   if actor=q.owner_id or (q.owner_id is not null and not agenda_private.verified(q.owner_id)) then raise insufficient_privilege; end if;
   if q.kind='event' then
    perform agenda_private.apply_event(q.owner_id,q.target::uuid,(q.details->>'version')::int,'publish',q.details->'fields',array(select jsonb_array_elements_text(q.details->'images')),null);
   elsif q.kind='business' then
    update agenda_private.inbox set status='replaced' where kind='business' and target=dest and status='approved';
   end if;
  end if;
  update agenda_private.inbox set reason=note,reviewer=actor,decided_at=now(),
   expires_at=case when kind='campaign' and op='approve' then now()+case when details->>'product' in ('premium','sponsor','commission') then interval '30 days' else interval '7 days' end end,
   status=case op when 'approve' then 'approved' when 'reject' then 'rejected' else 'closed' end where id=q.id;
 else raise sqlstate 'PT422'; end if;
 insert into agenda_private.decisions(actor,action,target,note) values(actor,op,coalesce(q.id::text||' · ','')||dest,note);
 return '{}';
end $$;
-- El importe es una estimación interna. No crea transacciones de pago.
create function agenda_private.record_commission() returns trigger language plpgsql security definer set search_path='' as $$
declare units integer:=case when new.status='sold' then old.quantity else old.quantity-new.quantity end; pct numeric;
begin
 if units>0 and old.status='approved' then
  select (details->>'rate')::numeric into pct from agenda_private.inbox where kind='campaign' and status='approved' and expires_at>now() and target=old.slug and details->>'product'='commission' order by decided_at desc limit 1;
  if pct between 5 and 10 then insert into agenda_private.commissions(offer,units,subtotal,rate) values(old.id,units,units*old.cents,pct); end if;
 end if;
 return new;
end $$;
create trigger city_commission after update of quantity on agenda_private.ticket_requests for each row execute function agenda_private.record_commission();
revoke all on function public.city_member(jsonb),public.city_public(jsonb),agenda_private.record_commission() from public,anon,authenticated;
grant execute on function public.city_member(jsonb) to authenticated;
grant execute on function public.city_public(jsonb) to anon;
notify pgrst,'reload schema';
commit;
