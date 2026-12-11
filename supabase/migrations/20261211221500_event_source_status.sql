-- El slug permanece como URL pública aunque cambie el título del proveedor.
alter table public.events
  add column if not exists source_id text,
  add column if not exists sale_status text not null default 'unknown'
    check (sale_status in ('unknown', 'available', 'sold_out', 'inactive', 'postponed', 'exchange'));

create unique index if not exists events_source_id_unique
  on public.events (source_id) where source_id is not null;
notify pgrst, 'reload schema';
