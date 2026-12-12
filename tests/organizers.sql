-- Ejecutar en una copia de prueba con el esquema de Supabase. No deja filas.
begin;
insert into auth.users(id,email_confirmed_at) values
  ('10000000-0000-4000-8000-000000000001',now()),
  ('10000000-0000-4000-8000-000000000002',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
  on conflict(singleton) do update set digest=excluded.digest;
update auth.users set email='prueba-ciudad@example.invalid' where id='10000000-0000-4000-8000-000000000001';
insert into auth.users(id,email_confirmed_at) values('10000000-0000-4000-8000-000000000003',now());
insert into agenda_private.editors values('10000000-0000-4000-8000-000000000003');
set local role authenticated;
set local request.jwt.claim.sub='10000000-0000-4000-8000-000000000001';
do $$
declare
  id1 uuid := gen_random_uuid();
  picture text;
  result jsonb;
  content jsonb := '{"name":"Recital","description":"Cuarteto de cuerdas","organizer":"Casa","category":"musica","start":"2030-03-05T17:00","end":"","location":"Sala 3","price":"0","url":""}';
begin
  begin
    perform public.my_events();
    raise exception 'Aceptó acceso directo sin autorización del servidor';
  exception when insufficient_privilege then null; end;
  perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
  picture := public.reserve_event_image();
  insert into storage.objects(bucket_id,name) values('agenda-afiches',picture);
  result := public.save_my_event(id1,0,'draft',content,array[picture],'recital');
  assert jsonb_array_length(public.my_events())=1;
  assert not exists(select 1 from public.events where slug=result->>'slug');
  assert not (result ? 'owner_id');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  assert public.my_events()='[]'::jsonb;
  assert not exists(select 1 from storage.objects where name=picture);
  begin
    perform public.save_my_event(id1,1,'publish',content,array[picture],'recital');
    raise exception 'Aceptó publicación ajena';
  exception when sqlstate 'PT404' then null; end;
  begin
    perform public.save_my_event(gen_random_uuid(),0,'draft',content,array[picture],'recital');
    raise exception 'Aceptó foto ajena';
  exception when sqlstate 'PT422' then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  begin
    perform public.save_my_event(id1,1,'publish',content,array[picture],'otro');
    raise exception 'Un correo sin verificar pudo enviar un evento';
  exception when sqlstate 'PT403' then null; end;
  perform public.city_member('{"action":"confirmed","email":"prueba-ciudad@example.invalid"}');
  result := public.save_my_event(id1,1,'publish',content,array[picture],'otro');
  assert result->>'review'='pending';
  assert not exists(select from public.events where slug=result->>'slug');
  assert public.my_events()->0->>'review'='pending';
  begin
   perform public.city_member('{"action":"desk"}');
   raise exception 'El dueño pudo abrir la bandeja';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
  perform public.city_member(jsonb_build_object('action','approve','id',public.city_member('{"action":"desk"}')->'rows'->0->>'id','reason','Revisado'));
  assert (select visible_until='2030-03-05T23:59:59' and tickets->0->>'price'='0'
    and cover_image='/api/afiches/'||picture from public.events where slug=result->>'slug');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  assert exists(select 1 from storage.objects where name=picture);
  delete from storage.objects where name=picture;
  assert not found;
  begin
    perform public.save_my_event(id1,3,'unpublish',null,null,null);
    raise exception 'Aceptó retiro ajeno';
  exception when sqlstate 'PT404' then null; end;
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  begin
    perform public.save_my_event(id1,1,'publish',content,'{}','recital');
    raise exception 'Aceptó una edición obsoleta';
  exception when sqlstate 'PT409' then null; end;
  perform public.save_my_event(id1,3,'unpublish',null,null,null);
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
  perform set_config('request.headers','{}',true);
  assert not exists(select 1 from storage.objects where name=picture);
  assert not exists(select 1 from public.events where slug=result->>'slug');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
  perform public.save_my_event(id1,4,'publish',content || '{"name":"Concierto"}','{}','otro');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
  perform public.city_member(jsonb_build_object('action','approve','id',public.city_member('{"action":"desk"}')->'rows'->0->>'id','reason','Revisado'));
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  assert (select count(*)=1 and bool_and(name='Concierto' and cover_image='')
    from public.events where slug=result->>'slug');
  assert (select count(*)=1 from public.discarded_event_images());
  delete from storage.objects where name=picture;
  assert found;
  result:=public.save_my_event(id1,6,'publish',content,'{}','otro');
  assert (select name='Concierto' from public.events where slug=result->>'slug');
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
  perform public.city_member(jsonb_build_object('action','reject','id',public.city_member('{"action":"desk"}')->'rows'->0->>'id','reason','Duplicado'));
  perform set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
  assert public.my_events()->0->>'reason'='Duplicado';
  assert (select name='Concierto' from public.events where slug=result->>'slug');
end $$;
rollback;
