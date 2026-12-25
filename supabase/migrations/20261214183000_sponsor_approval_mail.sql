begin;
set local lock_timeout='5s';

-- La aprobación y el aviso se registran juntos. La dirección solo se lee al enviar.
create table agenda_private.sponsor_notices(
  campaign uuid primary key references agenda_private.inbox(id) on delete cascade,
  attempts integer not null default 0,
  first_attempt timestamptz,
  next_attempt timestamptz not null default now(),
  sent_at timestamptz,
  receipt uuid
);
alter table agenda_private.sponsor_notices enable row level security;
revoke all on agenda_private.sponsor_notices from public,anon,authenticated;
create index sponsor_notices_ready on agenda_private.sponsor_notices(next_attempt) where sent_at is null;

create function agenda_private.enqueue_sponsor_notice() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into agenda_private.sponsor_notices(campaign) values(new.id) on conflict do nothing;
 return new;
end $$;
revoke all on function agenda_private.enqueue_sponsor_notice() from public,anon,authenticated;
create trigger sponsor_approval_notice after update of status on agenda_private.inbox
 for each row when (new.kind='campaign' and new.details->>'product'='sponsor'
 and old.status='pending' and new.status='approved' and new.reviewer is not null
 and new.expires_at is null and not (new.details ? 'order'))
 execute function agenda_private.enqueue_sponsor_notice();

create function public.sponsor_mail(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 op text:=input->>'action';
 wanted uuid:=(input->>'campaign')::uuid;
 result jsonb;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 if op='claim' then
  -- Serializa el intento inmediato y la recuperación programada. Se reintenta
  -- durante menos de 24 horas con la misma clave de idempotencia de Resend.
  with queue as (
    select n.campaign,i.target,u.email
    from agenda_private.sponsor_notices n join agenda_private.inbox i on i.id=n.campaign
    join auth.users u on u.id=i.owner_id
    where (wanted is null or n.campaign=wanted)
     and n.sent_at is null and n.next_attempt<=now() and n.attempts<10
     and (n.first_attempt is null or n.first_attempt>now()-interval '23 hours')
     and i.kind='campaign' and i.details->>'product'='sponsor' and i.status='approved'
     and i.expires_at is null and not (i.details ? 'order')
     and u.email_confirmed_at is not null and agenda_private.verified(i.owner_id)
    order by n.next_attempt limit 5 for update of n skip locked
  ), taken as (
    update agenda_private.sponsor_notices n
     set attempts=n.attempts+1,first_attempt=coalesce(n.first_attempt,now()),
      next_attempt=now()+interval '2 minutes'*power(2,n.attempts)
     from queue q where n.campaign=q.campaign
     returning n.campaign,q.target,q.email
  ) select jsonb_agg(to_jsonb(t)) into result from taken t;
  return coalesce(result,'[]');
 elsif op='sent' then
   update agenda_private.sponsor_notices set sent_at=now(),receipt=(input->>'receipt')::uuid
    where campaign=wanted and attempts>0 and sent_at is null and input->>'receipt' is not null;
   return to_jsonb(found);
 elsif op='states' then
   select jsonb_object_agg(n.campaign,case when n.sent_at is not null then 'sent'
    when n.attempts>=10 or n.first_attempt<=now()-interval '23 hours' then 'failed'
    else 'queued' end) into result
   from agenda_private.sponsor_notices n join agenda_private.inbox i on i.id=n.campaign
   where i.status='approved' and i.expires_at is null and not(i.details ? 'order');
   return coalesce(result,'{}');
 end if;
 raise sqlstate 'PT422';
end $$;
revoke all on function public.sponsor_mail(jsonb) from public,anon,authenticated;
grant execute on function public.sponsor_mail(jsonb) to anon;
notify pgrst,'reload schema';
commit;
