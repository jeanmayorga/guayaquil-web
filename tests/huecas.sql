begin;
insert into auth.users(id,email,email_confirmed_at) values ('30000000-0000-4000-8000-000000000041','host@example.invalid',now());
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8'))) on conflict(singleton) do update set digest=excluded.digest;
set local role anon;
do $$
begin
 begin perform public.taste('{"action":"totals"}');raise exception 'anon';exception when insufficient_privilege then null;end;
 perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
 set local role authenticated;
 perform set_config('request.jwt.claim.sub','30000000-0000-4000-8000-000000000041',true);
 begin perform public.taste('{"action":"vote","choice":"uno"}');raise exception 'unverified';exception when sqlstate 'PT403' then null;end;
 perform public.city_member('{"action":"confirmed","email":"host@example.invalid"}');
 assert public.taste('{"action":"vote","choice":"uno"}')->>'choice'='uno';
 assert public.taste('{"action":"vote","choice":"dos"}')->'totals'='{"dos":1}'::jsonb;
 assert public.taste('{"action":"totals"}')->>'choice' is null;
 assert public.taste('{"action":"vote","choice":null}')->'totals'='{}'::jsonb;
end $$;
rollback;
