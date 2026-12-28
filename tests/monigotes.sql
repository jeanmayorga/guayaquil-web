-- Solo en la base aislada, con los roles y las migraciones del proyecto.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('40000000-0000-4000-8000-000000000001','editor@example.invalid',now()),
 ('40000000-0000-4000-8000-000000000002','autor@example.invalid',now());
insert into agenda_private.editors values('40000000-0000-4000-8000-000000000001');
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
set local role authenticated;
do $$
declare photo_id text;
begin
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 perform set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
 perform public.monigote_action('vote','Avatar');
 perform public.monigote_action('vote','Roblox');
 assert public.monigote_board('roblox')->'votes'='{"Roblox":1}'::jsonb;
 perform public.monigote_action('photo','roblox','sample');
 assert public.monigote_board('roblox')->'photos'='null'::jsonb;
 begin
  perform public.monigote_action('pending','');
  raise exception 'Acceso sin permiso editorial';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
 photo_id:=public.monigote_action('pending','')->0->>'id';
 perform public.monigote_action('approve',photo_id);
 assert public.monigote_board('roblox')->'photos'='["sample"]'::jsonb;
 perform public.monigote_action('remove',photo_id);
 assert public.monigote_board('roblox')->'photos'='null'::jsonb;
end $$;
rollback;
