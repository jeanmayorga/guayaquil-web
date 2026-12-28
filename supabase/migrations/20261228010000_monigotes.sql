begin;
create table agenda_private.monigote_votes (
 voter uuid primary key references auth.users on delete cascade,
 figure text not null check(length(figure) between 1 and 60)
);
create table agenda_private.monigote_photos (
 id uuid primary key default gen_random_uuid(),
 author uuid not null references auth.users on delete cascade,
 stop text not null check(length(stop) between 1 and 32),
 image text not null check(length(image) between 1 and 200000),
 created timestamptz not null default now(),
 approved boolean not null default false,
 unique(author,stop)
);
revoke all on agenda_private.monigote_votes,agenda_private.monigote_photos from public,anon,authenticated;
alter table agenda_private.monigote_votes enable row level security;
alter table agenda_private.monigote_photos enable row level security;

create function public.monigote_board(place text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'votes',(select jsonb_object_agg(figure,n) from (select figure,count(*) n from agenda_private.monigote_votes group by figure) v),
 'photos',(select jsonb_agg(image) from (select image from agenda_private.monigote_photos where approved and stop=place order by created desc limit 4) p))
$$;
revoke all on function public.monigote_board(text) from public;
grant execute on function public.monigote_board(text) to anon,authenticated;

create function public.monigote_action(operation text, target text, payload text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=agenda_private.organizer();
begin
 if operation='vote' then
 insert into agenda_private.monigote_votes values(actor,target)
 on conflict(voter) do update set figure=excluded.figure;
 elsif operation='photo' then
 insert into agenda_private.monigote_photos(author,stop,image) values(actor,target,payload);
 else
 if not exists(select from agenda_private.editors where user_id=actor) then raise insufficient_privilege; end if;
 if operation='approve' then
 update agenda_private.monigote_photos set approved=true where id=target::uuid;
 elsif operation='remove' then
 delete from agenda_private.monigote_photos where id=target::uuid;
 elsif operation='pending' then
 return coalesce((select jsonb_agg(p) from (select id,stop,image,created from agenda_private.monigote_photos where not approved order by created limit 8) p),'[]'::jsonb);
 elsif operation='published' then
 return coalesce((select jsonb_agg(p) from (select id,stop,image,created from agenda_private.monigote_photos where approved and created<coalesce(nullif(target,'')::timestamptz,'infinity') order by created desc limit 8) p),'[]'::jsonb);
 else raise invalid_parameter_value; end if;
 end if;
 return '{}'::jsonb;
end $$;
revoke all on function public.monigote_action(text,text,text) from public,anon;
grant execute on function public.monigote_action(text,text,text) to authenticated;
commit;
