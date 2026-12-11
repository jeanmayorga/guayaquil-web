begin;
alter table public.events add column visible_until timestamp generated always as (
 case when end_at=start_at then date_trunc('day', start_at) + interval '1 day' - interval '1 second' else end_at end
) stored;
create index events_visible_until on public.events(visible_until);
alter table public.agenda_runs add column failed int not null default 0,
 add column quality_warnings int not null default 0,
 add column pending text[] not null default '{}';

create table public.agenda_push (
 owner_hash text primary key,
 endpoint text unique not null,
 keys jsonb not null,
 saved text[] not null,
 news boolean not null,
 snapshot jsonb not null,
 updated_at timestamptz not null default now()
);
alter table public.agenda_push enable row level security;
revoke all on public.agenda_push from public,anon,authenticated;
grant select,insert,update,delete on public.agenda_push to anon;
create policy push_writer on public.agenda_push for all to anon
 using ((select agenda_private.is_writer())) with check ((select agenda_private.is_writer()));
notify pgrst,'reload schema';
commit;
