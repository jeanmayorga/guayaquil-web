begin;
insert into auth.users(id,email,email_confirmed_at) values ('30000000-0000-4000-8000-000000000041','host@example.invalid',now()),('30000000-0000-4000-8000-000000000042','team@example.invalid',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8'))) on conflict(singleton) do update set digest=excluded.digest;
insert into agenda_private.editors values('30000000-0000-4000-8000-000000000042');
set local role anon;
do $$
declare who text:='30000000-0000-4000-8000-000000000041';team text:='30000000-0000-4000-8000-000000000042';
 topic text;body jsonb;item jsonb;list jsonb;
begin
 begin perform public.local_board('{"action":"catalog"}');raise exception 'anon';exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',who,true);
 begin perform public.local_board('{"action":"send","kind":"marca","content":{}}');raise exception 'pendiente';exception when sqlstate 'PT403' then null;end;
 perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
 foreach topic in array array['marca','causa','empleo'] loop
 body:=jsonb_build_object('kind',topic,'content',jsonb_build_object('name','Local','until',current_date+3));
 list:=jsonb_build_object('kind',topic,'action','catalog');
 item:=public.local_board(body||'{"action":"send"}');
 assert public.local_board(list)='[]'::jsonb;
 begin perform public.local_board(item||'{"action":"approve"}');raise exception 'autopublicación';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',team,true);
 begin perform public.local_board(item||'{"action":"withdraw"}');raise exception 'otra cuenta';exception when sqlstate 'PT404' then null;end;
 assert public.local_board('{"action":"desk"}')#>>'{0,contact}'='host@example.invalid';
 perform public.local_board(item||'{"action":"approve"}');
 set local role anon;
 assert public.local_board(list)#>>'{0,content,name}'='Local';
 assert position('actor' in public.local_board(list)::text)=0;
 assert position('example.invalid' in public.local_board(list)::text)=0;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',who,true);
 perform public.local_board(item||'{"action":"withdraw"}');
 assert public.local_board(list)='[]'::jsonb;
 end loop;
end $$;
rollback;
