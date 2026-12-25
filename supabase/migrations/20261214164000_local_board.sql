begin;
set local lock_timeout='5s';
create table agenda_private.community_posts(
 id uuid primary key default gen_random_uuid(),
 actor uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('marca','causa','empleo')),
 content jsonb not null check(jsonb_typeof(content)='object' and octet_length(content::text)<=9000),
 status text not null default 'pending' check(status in ('pending','approved','rejected','closed')),
 created_at timestamptz not null default now(),
 decision_at timestamptz, reviewer uuid, expires date
);
create index posts_by_owner on agenda_private.community_posts(actor,created_at desc);
create index posts_by_status on agenda_private.community_posts(kind,status,expires);
alter table agenda_private.community_posts enable row level security;
revoke all on agenda_private.community_posts from public,anon,authenticated;

create function public.local_board(input jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=input->>'action'; uid uuid; topic text:=input->>'kind'; post agenda_private.community_posts;
 today date:=timezone('America/Guayaquil',now())::date; deadline date;
begin
 if not agenda_private.is_writer() then raise insufficient_privilege;end if;
 if op='catalog' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'content',content,'expires',expires) order by decision_at desc)
   from agenda_private.community_posts where kind=topic and status='approved' and (expires is null or expires>=today)),'[]');
 end if;
 uid:=agenda_private.organizer();
 if op='mine' then
   return coalesce((select jsonb_agg(to_jsonb(p)-'actor'-'reviewer' order by created_at desc) from agenda_private.community_posts p where actor=uid and kind=topic),'[]');
 elsif op='send' then
   if not agenda_private.verified(uid) then raise sqlstate 'PT403';end if;
   perform pg_advisory_xact_lock(hashtextextended(uid::text,589));
   if (select count(*) from agenda_private.community_posts where actor=uid and created_at>now()-interval '24 hours')>=8 then raise sqlstate 'PT429';end if;
   if topic<>'marca' then
     deadline:=(input#>>'{content,until}')::date;
     if deadline is null or deadline<today or deadline>today+90 then raise sqlstate 'PT422';end if;
   end if;
   if exists(select from agenda_private.community_posts where actor=uid and kind=topic and content=input->'content' and status in ('pending','approved') and (expires is null or expires>=today)) then raise sqlstate 'PT409';end if;
   insert into agenda_private.community_posts(actor,kind,content,expires) values(uid,topic,input->'content',deadline) returning * into post;
 elsif op='withdraw' then
   update agenda_private.community_posts set status='closed',decision_at=now() where id=(input->>'id')::uuid and actor=uid and status in ('pending','approved') returning * into post;
   if not found then raise sqlstate 'PT404';end if;
 else
   if not exists(select from agenda_private.editors where user_id=uid) then raise insufficient_privilege;end if;
   if op='desk' then
     return coalesce((select jsonb_agg(to_jsonb(p)-'actor'-'reviewer'||jsonb_build_object('contact',u.email) order by p.created_at desc)
       from agenda_private.community_posts p join auth.users u on u.id=p.actor where status in ('pending','approved') and (expires is null or expires>=today)),'[]');
   end if;
   if op not in ('approve','reject','close') then raise sqlstate 'PT422';end if;
   update agenda_private.community_posts set status=case op when 'approve' then 'approved' when 'reject' then 'rejected' else 'closed' end,
    reviewer=uid,decision_at=now() where id=(input->>'id')::uuid and status=case op when 'close' then 'approved' else 'pending' end
    and (expires is null or expires>=today) returning * into post;
   if not found then raise sqlstate 'PT409';end if;
 end if;
 return jsonb_build_object('id',post.id,'kind',post.kind,'status',post.status);
end $$;
revoke all on function public.local_board(jsonb) from public,anon,authenticated;
grant execute on function public.local_board(jsonb) to anon,authenticated;
notify pgrst,'reload schema';
commit;
