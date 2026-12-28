begin;
set local lock_timeout='5s';
-- Exclusividad entre cuentas, incluso si dos pagos se inician a la vez.
create unique index one_monigotes_sponsor on agenda_private.shop_orders(target)
 where target='sponsor:gye-monigotes-2026' and status in ('creating','pending','paid');

create function agenda_private.monigotes_ad_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare closing constant timestamptz:='2027-01-02 00:00:00-05';
begin
 if tg_table_name='inbox' then
   if tg_op='INSERT' or (new.status='approved' and new.expires_at is null) then
     if now()>=closing-interval '15 minutes' or new.details->>'product' is distinct from 'sponsor'
       or coalesce(new.details->>'link','') !~ '^https://'
       or length(coalesce(new.details->>'image','')) not between 4 and 36000
       or exists(select from agenda_private.shop_orders where target='sponsor:gye-monigotes-2026' and status='paid')
     then raise sqlstate 'PT409';end if;
   elsif new.expires_at is not null and new.details ? 'order' then new.expires_at:=closing;
   end if;
 elsif new.status='paid' then new.expires_at:=closing;
 elsif new.status in ('creating','pending') then
   if now()>=closing-interval '15 minutes' or new.product<>'sponsor' or new.cents<>10000 then raise sqlstate 'PT409';end if;
   if tg_op='INSERT' then
     perform pg_advisory_xact_lock(hashtextextended(new.target,75));
     update agenda_private.shop_orders set status='failed' where target=new.target and status='creating' and created_at<now()-interval '2 minutes';
     if exists(select from agenda_private.shop_orders where target=new.target and status in ('creating','pending','paid')) then raise sqlstate 'PT409';end if;
   end if;
 end if;
 return new;
end $$;
revoke all on function agenda_private.monigotes_ad_guard() from public,anon,authenticated;
create trigger zz_monigotes_ad before insert or update on agenda_private.inbox
 for each row when(new.kind='campaign' and new.target='gye-monigotes-2026') execute function agenda_private.monigotes_ad_guard();
create trigger monigotes_order before insert or update on agenda_private.shop_orders
 for each row when(new.target='sponsor:gye-monigotes-2026') execute function agenda_private.monigotes_ad_guard();

create function public.monigotes_ad() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select case
  when o.status='paid' and i.status='approved' and i.expires_at>now() and now()<'2027-01-02 00:00-05' then
   jsonb_build_object('state','paid','title',i.details->>'title','link',i.details->>'link','image',i.details->>'image')
  when o.status='paid' then '{"state":"closed"}'::jsonb
  else '{"state":"reserved"}'::jsonb end
 from agenda_private.shop_orders o join agenda_private.inbox i on i.id=o.campaign
 where o.target='sponsor:gye-monigotes-2026' and (o.status in ('pending','paid') or (o.status='creating' and o.created_at>=now()-interval '2 minutes'))),
 jsonb_build_object('state',case when now()<'2027-01-01 23:45-05' then 'available' else 'closed' end))
$$;
revoke all on function public.monigotes_ad() from public;
grant execute on function public.monigotes_ad() to anon,authenticated;
notify pgrst,'reload schema';
commit;
