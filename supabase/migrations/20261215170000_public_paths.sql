begin;
set local lock_timeout = '5s';

-- El registro conserva también las reservas de fichas retiradas. Nunca reasignar
-- a otro recurso una dirección que pudo imprimirse o compartirse.
create table agenda_private.public_routes (
  path text primary key,
  resource text not null,
  ref text not null,
  unique(resource,ref)
);
revoke all on agenda_private.public_routes from public,anon,authenticated;
alter table agenda_private.public_routes enable row level security;
insert into agenda_private.public_routes(path,resource,ref)
select path,'reserved',path from unnest(array[
  '/eventos/november-fest','/eventos/la-reina-del-flow-daule',
  '/futbol/monumental','/futbol/capwell','/futbol/christian-benitez',
  '/negocios/cartelera','/@admin','/@guayaquil','/@guayaquilapp','/@soporte'
]) path;

create function agenda_private.url_slug(value text) returns text
language sql immutable set search_path='' as $$
  select trim(both '-' from regexp_replace(lower(translate(normalize(coalesce(value,''), NFC),
    'áéíóúüñÁÉÍÓÚÜÑàèìòùçÀÈÌÒÙÇ','aeiouunAEIOUUNaeioucAEIOUC')), '[^a-z0-9]+','-','g'))
$$;

create function agenda_private.claim_path(kind text, identifier text, prefix text,
  label text, area text default null, day date default null) returns text
language plpgsql set search_path='' as $$
declare
  base text := coalesce(nullif(rtrim(left(agenda_private.url_slug(label),72),'-'),''),'ficha');
  zone text := rtrim(left(agenda_private.url_slug(area),28),'-');
  stamp text := extract(day from day)::int || '-' ||
    (array['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'])[extract(month from day)::int];
  candidate text; saved text; stem text; n int := 1;
begin
  select path into saved from agenda_private.public_routes where resource=kind and ref=identifier;
  if found then return saved; end if;
  candidate := prefix || base;
  loop
    insert into agenda_private.public_routes(path,resource,ref) values(candidate,kind,identifier)
      on conflict do nothing;
    if found then return candidate; end if;
    -- Puede haber ganado otra transacción, tanto para el mismo registro como para un homónimo.
    select path into saved from agenda_private.public_routes where resource=kind and ref=identifier;
    if found then return saved; end if;
    if zone<>'' and position(zone in base)=0 then
      candidate:=candidate||'-'||zone; zone:='';
    elsif stamp is not null then
      candidate:=candidate||'-'||stamp; stamp:=null;
    else
      stem:=coalesce(stem,candidate);
      n:=n+1;
      candidate:=stem||'-'||n;
    end if;
  end loop;
end $$;

alter table public.events add column public_path text;
create index events_public_path on public.events(public_path);
create function agenda_private.event_route() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  title text := agenda_private.url_slug(replace(new.name,'&',' y '));
  prefix text := '/eventos/';
  edition text := substring(new.slug from '-(20[0-9]{2})(?:-|$)');
  custom text;
  provider text := split_part(new.slug,'-',1);
  place text := split_part(new.location_name,',',1);
begin
  if tg_op='UPDATE' and old.public_path is not null then
    new.public_path:=old.public_path;
    return new;
  end if;
  select e.public_path into new.public_path from public.events e where e.slug=new.slug;
  if new.public_path is not null then return new; end if;

  if provider='ligapro' then
    prefix:='/futbol/';
    edition:=extract(year from new.start_at)::int::text;
  elsif provider='org' then
    select details#>>'{fields,publicSlug}' into custom from agenda_private.inbox
      where kind='event' and target=substring(new.source_id from 5) and status='pending'
      and details->>'slug'=new.slug order by created_at desc limit 1;
    edition:=null;
  elsif provider in ('ts','m2g','smart','exito','bp','omt') and length(title)>3
     and length(agenda_private.url_slug(place))>3 and lower(place) not in ('guayaquil','por confirmar') then
    -- Solo agrupar fuentes distintas con el mismo espectáculo, sede, hora y funciones.
    perform pg_advisory_xact_lock(hashtextextended(title,812));
    select e.public_path into new.public_path from public.events e
      where e.public_path is not null and e.sale_status<>'inactive'
        and split_part(e.slug,'-',1) in ('ts','m2g','smart','exito','bp','omt')
        and split_part(e.slug,'-',1)<>provider and e.start_at=new.start_at
        and agenda_private.url_slug(replace(e.name,'&',' y '))=title
        and agenda_private.url_slug(e.location_name)=agenda_private.url_slug(new.location_name)
        and agenda_private.url_sessions(e.tickets::jsonb)=agenda_private.url_sessions(new.tickets::jsonb)
        order by e.id limit 1;
    if new.public_path is not null then return new; end if;
  else
    edition:=null;
  end if;
  title:=regexp_replace(title,'-(en-)?(guayaquil|gye)(-|$)','\3','g');
  title:=regexp_replace(title,'-(20[0-9][0-9])-\1$','-\1');
  if new.slug='ts-la-reina-del-flow-daule-2026' then title:='la-reina-del-flow-daule'; end if;
  if edition is not null and title !~ '(^|-)20[0-9]{2}(-|$)' then title:=title||'-'||edition; end if;
  new.public_path:=agenda_private.claim_path('event',new.slug,prefix,
    coalesce(nullif(agenda_private.url_slug(custom),''),nullif(title,''),'evento'),place,new.start_at::date);
  return new;
end $$;

create function agenda_private.url_sessions(t jsonb) returns text[] language sql immutable set search_path='' as $$
  select array(select distinct session from (
    select coalesce(ticket->>'session',substring(ticket->>'name' from '_(20[0-9-]+T[0-9:]+)$')) session
    from jsonb_array_elements(case when jsonb_typeof(t)='array' then t else '[]'::jsonb end) ticket
  ) times where session is not null order by session)
$$;
create trigger event_public_route before insert or update on public.events
  for each row execute function agenda_private.event_route();
-- La agenda vigente recibe primero las direcciones cortas. No tocar slug ni fechas de importación.
do $$
declare item record;
begin
  for item in select id from public.events
    order by (sale_status<>'inactive' and visible_until>=timezone('America/Guayaquil',now())) desc,
    start_at,id
  loop
    update public.events set public_path=null where id=item.id;
  end loop;
end $$;
alter table public.events alter column public_path set not null;

create function agenda_private.directory_route() returns trigger
language plpgsql security definer set search_path='' as $$
declare label text; identity_key text;
begin
  if tg_table_name='inbox' then
    if new.kind<>'business' or new.status<>'approved' then return new; end if;
    label:=coalesce(nullif(new.details->>'handle',''),new.details->>'name');
    identity_key:='business:'||new.target;
    perform agenda_private.claim_path('business',new.target,'/negocios/',label,new.details->>'zone');
  elsif tg_table_name='service_pages' then
    label:=coalesce(nullif(new.config->>'handle',''),new.title);
    perform agenda_private.claim_path('service',new.id::text,
      case new.product when 'menu' then '/menu/' when 'booking' then '/reservas/' else '/organizadores/' end,label);
    if new.product<>'profile' then return new; end if;
    identity_key:='service:'||new.id;
  else
    if new.status<>'approved' then return new; end if;
    label:=new.content->>'name';
    if new.kind='empleo' then label:=concat_ws(' ',label,split_part(new.content#>>'{items,0}',' · ',2)); end if;
    perform agenda_private.claim_path('board',new.id::text,
      case new.kind when 'empleo' then '/empleo/' when 'marca' then '/hecho-en-guayaquil/' else '/ayuda/' end,
      label,new.content->>'zone');
    return new;
  end if;
  perform agenda_private.claim_path('handle',identity_key,'/@',replace(agenda_private.url_slug(label),'-',''));
  return new;
end $$;
create trigger business_public_route after insert or update of status on agenda_private.inbox
  for each row execute function agenda_private.directory_route();
create trigger service_public_route after insert or update of title on agenda_private.service_pages
  for each row execute function agenda_private.directory_route();
create trigger board_public_route after insert or update of status on agenda_private.community_posts
  for each row execute function agenda_private.directory_route();
update agenda_private.inbox set status=status where kind='business' and status='approved';
update agenda_private.service_pages set title=title;
update agenda_private.community_posts set status=status where status='approved';

-- Solo devolver direcciones de fichas visibles. El contenido sigue pasando por las RPC originales.
create function public.public_directory_routes() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not agenda_private.is_writer() then raise insufficient_privilege; end if;
  return (with visible as (
    select 'business' kind,i.target ref,i.details->>'name' title,
      case when i.details->>'linkProfiles'='true' then i.owner_id end linked
      from agenda_private.inbox i where i.kind='business' and i.status='approved'
    union all
    select 'service',p.id::text,p.title,
      case when p.product='profile' and p.config->>'linkProfiles'='true' then p.owner_id end
      from agenda_private.live_pages p
    union all
    select 'board',c.id::text,c.content->>'name',null::uuid from agenda_private.community_posts c
      where c.status='approved' and (c.expires is null or c.expires>=timezone('America/Guayaquil',now())::date)
  ), links as (
    select v.*,r.path,h.path handle
      from visible v join agenda_private.public_routes r on r.resource=v.kind and r.ref=v.ref
      left join agenda_private.public_routes h on h.resource='handle' and h.ref=v.kind||':'||v.ref
  )
  select coalesce(jsonb_agg(jsonb_build_object('key',a.ref,'kind',a.kind,'path',a.path,'handle',a.handle,
    'related',case when a.linked is not null then
      (select jsonb_agg(jsonb_build_object('path',b.path,'title',b.title) order by b.title)
        from links b where b.linked=a.linked and b.path<>a.path) end)), '[]')
  from links a);
end $$;

-- Las cadenas ya comparten títulos normalizados en la cartelera. Mantener la reserva al rotar la oferta.
create function public.movie_routes(titles text[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare film text; result jsonb:='{}';
begin
  if not agenda_private.is_writer() then raise insufficient_privilege; end if;
  if cardinality(titles)>500 then raise sqlstate 'PT422'; end if;
  for film in select distinct f from unnest(titles) f where length(f) between 1 and 200 order by f loop
    result:=result||jsonb_build_object(film,agenda_private.claim_path('movie',film,'/cine/',film));
  end loop;
  return result;
end $$;
create function public.past_movie_title(address text) returns text
language plpgsql stable security definer set search_path='' as $$
begin
  if not agenda_private.is_writer() then raise insufficient_privilege; end if;
  return (select ref from agenda_private.public_routes where resource='movie' and path=address);
end $$;
revoke all on function agenda_private.url_slug(text),agenda_private.url_sessions(jsonb),
  agenda_private.claim_path(text,text,text,text,text,date),agenda_private.directory_route(),agenda_private.event_route()
  from public,anon,authenticated;
revoke all on function public.public_directory_routes(),public.movie_routes(text[]),public.past_movie_title(text) from public,anon,authenticated;
grant execute on function public.public_directory_routes(),public.movie_routes(text[]),public.past_movie_title(text) to anon;
notify pgrst,'reload schema';
commit;
