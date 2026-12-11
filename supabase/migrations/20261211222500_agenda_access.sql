begin;
create schema if not exists agenda_private;
revoke all on schema agenda_private from public, anon, authenticated;
create table if not exists agenda_private.writer (
  singleton boolean primary key default true check (singleton),
  digest bytea not null
);
revoke all on agenda_private.writer from public, anon, authenticated;

-- Solo se guarda el hash SHA-256. El token se entrega por separado al importador.
create or replace function agenda_private.is_writer() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from agenda_private.writer
    where digest = sha256(convert_to(
      nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-agenda-token', 'UTF8'
    ))
  )
$$;
revoke all on function agenda_private.is_writer() from public;
grant execute on function agenda_private.is_writer() to anon, authenticated;

alter table public.events enable row level security;
revoke all on public.events from public, anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert, update on public.events to anon;
create policy agenda_read on public.events for select to anon, authenticated
  using (sale_status <> 'inactive' or (select agenda_private.is_writer()));
create policy agenda_insert on public.events for insert to anon
  with check ((select agenda_private.is_writer()));
create policy agenda_update on public.events for update to anon
  using ((select agenda_private.is_writer())) with check ((select agenda_private.is_writer()));

create table public.agenda_runs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  provider text not null, ok boolean not null, duration_ms int not null,
  imported int not null, added int not null, duplicates int not null,
  missing_prices int not null
);
create index agenda_runs_latest on public.agenda_runs (provider, created_at desc);
alter table public.agenda_runs enable row level security;
revoke all on public.agenda_runs from public, anon, authenticated;
grant select, insert on public.agenda_runs to anon;
create policy runs_insert on public.agenda_runs for insert to anon
  with check ((select agenda_private.is_writer()));
create policy runs_read on public.agenda_runs for select to anon
  using ((select agenda_private.is_writer()));
notify pgrst, 'reload schema';
commit;
