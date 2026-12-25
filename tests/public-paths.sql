-- Solo en una base aislada con las migraciones del proyecto.
begin;
insert into agenda_private.writer(digest) values(sha256(convert_to('ruta-local','UTF8')))
  on conflict(singleton) do update set digest=excluded.digest;
insert into auth.users(id,email,email_confirmed_at) values
 ('82000000-0000-4000-8000-000000000001','usuario@example.invalid',now()),
 ('82000000-0000-4000-8000-000000000002','editor@example.invalid',now());
insert into agenda_private.editors values('82000000-0000-4000-8000-000000000002');
do $$
declare
  first_path text;
  path text;
  k int;
  booking uuid:=gen_random_uuid();
  actor uuid:='82000000-0000-4000-8000-000000000001';
  hidden uuid:=gen_random_uuid();
  c jsonb;
begin
  assert agenda_private.url_slug('¡Música, Ñandú!')='musica-nandu';
  for k in 1..5 loop
    insert into public.events(slug,name,location_name,start_at,end_at)
      values('ts-prueba-ruta-'||k,'Noche de Salsa · Guayaquil','Urdesa','2030-12-15 18:00','2030-12-15 19:00') returning public_path into path;
    assert path='/eventos/noche-de-salsa'||(array['','-urdesa','-urdesa-15-dic','-urdesa-15-dic-2','-urdesa-15-dic-3'])[k],path;
  end loop;
  insert into public.events(slug,name,location_name,start_at,end_at)
    values('m2g-ruta','Noche de Salsa · Guayaquil','Urdesa','2030-12-15 18:00','2030-12-15 19:00') returning public_path into first_path;
  assert first_path='/eventos/noche-de-salsa';
  insert into public.events(slug,name,location_name,start_at,end_at)
    values('m2g-ruta-distinta','Noche de Salsa · Guayaquil','Urdesa','2030-12-16 18:00','2030-12-16 19:00') returning public_path into path;
  assert path<>first_path;
  insert into public.events(slug,name,location_name,start_at,end_at)
    values('ts-prueba-ruta-1','Otro título','Centro','2031-02-15 18:00','2031-02-15 19:00')
    on conflict(slug) do update set name=excluded.name,start_at=excluded.start_at returning public_path into path;
  assert path=first_path;
  update public.events set sale_status='inactive',public_path='/eventos/falso' where slug='ts-prueba-ruta-1' returning public_path into path;
  assert path=first_path;
  insert into public.events(slug,name,start_at,end_at) values('ligapro-123','Barcelona vs. Emelec','2030-10-25','2030-10-26') returning public_path into path;
  assert path='/futbol/barcelona-vs-emelec-2030';
  insert into public.events(slug,name,start_at,end_at) values('m2g-test-reserved','November Fest','2030-08-12','2030-08-13') returning public_path into path;
  assert path<>'/eventos/november-fest';
  insert into agenda_private.inbox(owner_id,kind,target,details,status) values
    (actor,'business','negocio-uno','{"name":"Café de Barrio","zone":"Centro","linkProfiles":true}','approved'),
    (actor,'business','negocio-dos','{"name":"Café de Barrio","zone":"Sur"}','approved'),
    (actor,'business','negocio-tres','{"name":"Privado"}','pending');
  insert into agenda_private.service_pages(id,owner_id,product,target,title,config,expires_at)
    values(booking,actor,'booking','negocio-uno','Café de Barrio','{}',now()+interval '1 day'),
    (hidden,actor,'menu','negocio-uno','Café de Barrio','{}',now()-interval '1 day');
  insert into agenda_private.community_posts(actor,kind,content,status,expires) values
    (actor,'empleo','{"name":"Barista","items":["Empresa · Café de Barrio"]}','approved',current_date+2);
  begin
    perform public.public_directory_routes();
    raise exception 'Se expusieron direcciones sin token';
  exception when insufficient_privilege then null;end;
  perform set_config('request.headers','{"x-agenda-token":"ruta-local"}',true);
  c:=public.public_directory_routes();
  assert c @> '[{"path":"/negocios/cafe-de-barrio","handle":"/@cafedebarrio"},{"path":"/negocios/cafe-de-barrio-sur","handle":"/@cafedebarrio-2"},{"path":"/empleo/barista-cafe-de-barrio"},{"path":"/reservas/cafe-de-barrio"}]';
  assert c->0->>'related' is null;
  update agenda_private.inbox set details=details||'{"linkProfiles":true}'::jsonb where target='negocio-dos';
  assert public.public_directory_routes() @> '[{"path":"/negocios/cafe-de-barrio","related":[{"path":"/negocios/cafe-de-barrio-sur"}]}]';
  assert c::text not like '%privado%' and c::text not like '%'||hidden||'%';
  update agenda_private.service_pages set title='Nuevo nombre' where id=booking;
  assert public.public_directory_routes() @> '[{"path":"/reservas/cafe-de-barrio"}]';
  update agenda_private.service_pages set active=false where id=booking;
  assert public.public_directory_routes()::text not like '%'||booking||'%';
  c:=public.movie_routes(array['Café','Cafe']);
  assert c->>'Café'<>c->>'Cafe';
  assert public.past_movie_title(c->>'Café')='Café';
  assert (public.movie_routes(array['Café'])->>'Café')=c->>'Café';
end $$;
set local role authenticated;
set local request.jwt.claim.sub='82000000-0000-4000-8000-000000000001';
do $$
declare item uuid:=gen_random_uuid(); result jsonb; submission uuid;
begin
  perform public.city_member('{"action":"confirmed","email":"usuario@example.invalid"}');
  result:=public.save_my_event(item,0,'publish',
    '{"name":"Concierto en el Río","publicSlug":"musica-al-aire-libre","category":"musica","organizer":"Casa","description":"Una tarde musical","location":"Sala A","start":"2030-09-09T15:00","end":"","price":"0","url":""}',
    '{}','concierto-en-el-rio');
  perform set_config('request.jwt.claim.sub','82000000-0000-4000-8000-000000000002',true);
  select (q->>'id')::uuid into submission from jsonb_array_elements(public.city_member('{"action":"desk"}')->'rows') q where q->>'target'=item::text;
  perform public.city_member(jsonb_build_object('action','approve','id',submission,'reason','Prueba de enlace'));
  assert exists(select from public.events where slug=result->>'slug' and public_path='/eventos/musica-al-aire-libre');
end $$;
rollback;
