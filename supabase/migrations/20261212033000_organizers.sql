begin;

-- Solo la versión publicada se copia a la cartelera. No incluye correo ni dueño.
alter table public.events
  add column category text,
  add column organizer text,
  add column gallery text[];

create table agenda_private.organizer_events (
  id uuid primary key,
  owner_id uuid not null references auth.users(id),
  slug text unique not null,
  version integer not null default 1,
  fields jsonb not null,
  images text[] not null default '{}',
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
create index organizer_events_owner on agenda_private.organizer_events(owner_id,updated_at desc);

create table agenda_private.event_images (
  filename text primary key default (gen_random_uuid()::text || '.webp'),
  owner_id uuid not null references auth.users(id),
  event_id uuid references agenda_private.organizer_events(id),
  created_at timestamptz not null default now(),
  removed boolean not null default false
);
create index event_images_owner on agenda_private.event_images(owner_id, created_at);
create index event_images_event on agenda_private.event_images(event_id);
alter table agenda_private.organizer_events enable row level security;
alter table agenda_private.event_images enable row level security;
revoke all on agenda_private.organizer_events, agenda_private.event_images from public, anon, authenticated;

-- Se exige el JWT del organizador y el encabezado privado del servidor.
create function agenda_private.organizer() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not agenda_private.is_writer() or not exists (
    select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
  ) then
    raise insufficient_privilege;
  end if;
  return auth.uid();
end $$;
revoke all on function agenda_private.organizer() from public, anon, authenticated;

create function public.my_events() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := agenda_private.organizer();
begin
  return coalesce((select jsonb_agg(to_jsonb(e) - 'owner_id' - 'updated_at' order by updated_at desc)
    from agenda_private.organizer_events e where owner_id = actor), '[]'::jsonb);
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('agenda-afiches','agenda-afiches',false,4194304,array['image/webp']);

-- El servidor obtiene un nombre aleatorio después de validar los bytes.
-- Nunca se admite sobrescribir una clave ni reutilizar una imagen retirada.
create function public.reserve_event_image() returns text
language plpgsql security definer set search_path = '' as $$
declare actor uuid := agenda_private.organizer(); key text;
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 1));
  if (select count(*) from agenda_private.event_images
    where owner_id = actor and created_at > now() - interval '1 hour') >= 40 then
    raise sqlstate 'PT429';
  end if;
  insert into agenda_private.event_images(owner_id) values(actor) returning filename into key;
  return key;
end $$;

create function agenda_private.image_access(key text, op text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from agenda_private.event_images i
    left join agenda_private.organizer_events e on i.event_id = e.id
    where i.filename = key and case op
      when 'read' then i.owner_id = auth.uid() or (e.published and not i.removed)
      when 'insert' then i.owner_id = auth.uid() and not i.removed and i.event_id is null
        and i.created_at > now() - interval '5 minutes'
      when 'delete' then i.owner_id = auth.uid() and i.removed
      else false end
  )
$$;
revoke all on function agenda_private.image_access(text,text) from public;
grant execute on function agenda_private.image_access(text,text) to anon,authenticated;
create policy agenda_image_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'agenda-afiches' and agenda_private.image_access(name,'read'));
create policy agenda_image_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'agenda-afiches' and agenda_private.image_access(name,'insert'));
create policy agenda_image_delete on storage.objects for delete to authenticated
  using (bucket_id = 'agenda-afiches' and agenda_private.image_access(name,'delete'));

create function public.discarded_event_images() returns setof text
language plpgsql security definer set search_path = '' as $$
declare actor uuid := agenda_private.organizer();
begin
  update agenda_private.event_images set removed = true
    where owner_id = actor and event_id is null and not removed
      and created_at < now() - interval '1 day';
  delete from agenda_private.event_images i where owner_id = actor and removed
    and created_at < now() - interval '1 hour'
    and not exists (select 1 from storage.objects where bucket_id='agenda-afiches' and name=i.filename);
  return query select i.filename from agenda_private.event_images i
    join storage.objects o on o.bucket_id='agenda-afiches' and o.name=i.filename
    where i.owner_id=actor and i.removed limit 40;
end $$;

create function public.save_my_event(
  event_key uuid, expected_version integer, operation text,
  content jsonb, photos text[], slug_base text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := agenda_private.organizer();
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

revoke all on function public.my_events(), public.reserve_event_image(),
  public.discarded_event_images(), public.save_my_event(uuid,integer,text,jsonb,text[],text)
  from public, anon, authenticated;
grant execute on function public.my_events(), public.reserve_event_image(),
  public.discarded_event_images(), public.save_my_event(uuid,integer,text,jsonb,text[],text)
  to authenticated;
notify pgrst,'reload schema';
commit;
