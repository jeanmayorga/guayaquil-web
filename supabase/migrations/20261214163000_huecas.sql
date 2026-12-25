begin;
set local lock_timeout='5s';
create table agenda_private.taste_votes(
 actor uuid primary key references auth.users(id) on delete cascade,
 choice text not null check(choice~'^[a-z0-9_-]{1,140}$')
);
alter table agenda_private.taste_votes enable row level security;
revoke all on agenda_private.taste_votes from public,anon,authenticated;
create function public.taste(input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 if input->>'action' in ('vote','mine') then
  uid:=agenda_private.organizer();
  if input->>'action'='vote' then
   if not agenda_private.verified(uid) then raise sqlstate 'PT403';end if;
   if input->>'choice' is null then delete from agenda_private.taste_votes where actor=uid;
   else insert into agenda_private.taste_votes values(uid,input->>'choice') on conflict(actor) do update set choice=excluded.choice;
   end if;
  end if;
 elsif input->>'action' is distinct from 'totals' then raise sqlstate 'PT422';end if;
 return jsonb_build_object('choice',(select choice from agenda_private.taste_votes where actor=uid),
 'totals',coalesce((select jsonb_object_agg(choice,n) from (select choice,count(*) n from agenda_private.taste_votes group by 1) votes),'{}'));
end $$;
revoke all on function public.taste(jsonb) from public,authenticated,anon;
grant execute on function public.taste(jsonb) to authenticated,anon;
notify pgrst,'reload schema';
commit;
