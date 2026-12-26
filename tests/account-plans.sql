-- Run in an isolated database with the project migrations installed.
begin;
insert into auth.users(id,email,email_confirmed_at, created_at) values
 ('50000000-0000-4000-8000-000000000001','editor@example.invalid',now(),now()),
 ('50000000-0000-4000-8000-000000000002','ana@example.invalid',now(),now()),
 ('50000000-0000-4000-8000-000000000003','luz@example.invalid',now(),now()),
 ('50000000-0000-4000-8000-000000000004','previous@example.invalid',now(),now()-interval '1 year');
insert into agenda_private.editors values('50000000-0000-4000-8000-000000000001');
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
set local role anon;
do $$
begin
 begin perform public.count_plan_visit(); raise exception 'no server token'; exception when insufficient_privilege then null; end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 perform public.count_plan_visit();
 begin perform public.my_plans('{"action":"read"}'); raise exception 'anon read'; exception when insufficient_privilege then null; end;
 begin perform public.record_plan_signup('50000000-0000-4000-8000-000000000004','{"source":"google.com"}'); raise exception 'retroactive'; exception when insufficient_privilege then null; end;
 begin perform public.record_plan_signup('50000000-0000-4000-8000-000000000002','{"source":"a@example.com"}'); raise exception 'email in tag'; exception when check_violation then null; end;
 perform public.record_plan_signup('50000000-0000-4000-8000-000000000002','{"source":"google.com","page":"/cine"}');
 perform public.record_plan_signup('50000000-0000-4000-8000-000000000002','{"source":"overwrite"}');
end $$;
set local role authenticated;
do $$
declare r jsonb;
begin
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',true);
 begin perform public.plan_accounts(0); raise exception 'not editor'; exception when insufficient_privilege then null; end;
 begin perform * from agenda_private.account_plans; raise exception 'private'; exception when insufficient_privilege then null; end;
 begin perform public.my_plans('{"action":"add","items":["../secret"]}'); raise exception 'unsafe id'; exception when check_violation then null; end;
 begin perform public.my_plans('{"action":"add","items":[null]}'); raise exception 'null'; exception when check_violation then null; end;
 perform public.my_plans('{"action":"add","items":["event-a","event-b","event-a"],"record":true}');
 perform public.my_plans('{"action":"add","items":["event-b","pelicula-c"],"record":true}');
 perform public.my_plans('{"action":"remove","item":"event-b","record":true}');
 r:=public.my_plans('{"action":"read"}');
 if r<>'{"saved":["pelicula-c","event-a"],"sharing":true}' then raise exception 'merge and remove %',r; end if;
 begin
  perform public.my_plans(jsonb_build_object('action','add','items',(select jsonb_agg('s'||n) from generate_series(1,500)n)));
  raise exception 'over limit';
 exception when sqlstate 'PT409' then null; end;
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000003',true);
 r:=public.my_plans('{"action":"read","owner_id":"50000000-0000-4000-8000-000000000002"}');
 if r<>'{"saved":[],"sharing":false}' then raise exception 'wrong owner %',r; end if;
 perform public.my_plans('{"action":"add","items":["private-x"],"record":true}');
 perform public.my_plans('{"action":"view","page":"/cine","record":true}');
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',true);
 r:=public.plan_accounts(0);
 if r::text like '%private-x%' or r::text like '%overwrite%' or r::text not like '%google.com%'
    or (r->>'saved')::int < 1 or r::text like '%editor@example.invalid%' then raise exception 'report %',r; end if;
end $$;
reset role;
update agenda_private.account_plans set first_save=now()-interval '1 day' where owner_id='50000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$
declare r jsonb;
begin
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',true);
 for i in 1..35 loop perform public.my_plans('{"action":"view","page":"/cine","record":true}');end loop;
 perform public.my_plans('{"action":"view","page":"/hoy","record":false}');
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',true);
 r:=public.plan_accounts(0);
 if (r->>'returned')::int < 1 or r::text like '%/hoy%' or
   not exists(select from jsonb_array_elements(r->'rows') a where a->>'email'='ana@example.invalid' and jsonb_array_length(a->'activity')=30)
   then raise exception 'retention'; end if;
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000002',true);
 r:=public.my_plans('{"action":"consent","enabled":false,"record":true}');
 if r<>'{"saved":["pelicula-c","event-a"],"sharing":false}' then raise exception 'withdrawal lost saved plans';end if;
 perform set_config('request.jwt.claim.sub','50000000-0000-4000-8000-000000000001',true);
 r:=public.plan_accounts(0);
 if r::text like '%google.com%' or r::text like '%pelicula-c%' or r::text like '%/cine%' then raise exception 'retained after withdrawal'; end if;
 perform set_config('request.headers','{}',true);
 begin perform public.my_plans('{"action":"read"}'); raise exception 'no server token'; exception when insufficient_privilege then null; end;
end $$;
rollback;
