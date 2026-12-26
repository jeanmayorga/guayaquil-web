begin;

-- No visitor identifier in the daily count. Start the comparison at installation.
create table agenda_private.plan_visits (
  day date primary key,
  started timestamptz not null default now(),
  visits bigint not null default 0
);
insert into agenda_private.plan_visits(day) values(timezone('America/Guayaquil',now())::date);
create table agenda_private.account_plans (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  saved text[] not null default '{}' check (cardinality(saved)<=500),
  shared_at timestamptz,
  arrival jsonb,
  activity jsonb not null default '[]' check(jsonb_array_length(activity)<=30),
  first_save timestamptz,
  returned timestamptz,
  check (shared_at is not null or
    (arrival is null and activity='[]' and first_save is null and returned is null))
);
alter table agenda_private.plan_visits enable row level security;
alter table agenda_private.account_plans enable row level security;
revoke all on agenda_private.plan_visits, agenda_private.account_plans from public,anon,authenticated;

create function public.count_plan_visit() returns void
language plpgsql security definer set search_path='' as $$
begin
  if not agenda_private.is_writer() then raise insufficient_privilege; end if;
  insert into agenda_private.plan_visits as v(day, visits)
  values(timezone('America/Guayaquil',now())::date,1)
  on conflict(day) do update set visits=v.visits+1;
end $$;

-- The application supplies the id from the server-side signUp response only.
create function public.record_plan_signup(account_id uuid, arrival jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not agenda_private.is_writer() or not exists(
    select from auth.users u where u.id=account_id and u.created_at>=now()-interval '5 minutes'
      and not coalesce(u.is_anonymous,false) and u.deleted_at is null
  ) then raise insufficient_privilege; end if;
  if arrival is not null and (
    jsonb_typeof(arrival)<>'object' or not arrival ? 'source'
    or (arrival - array['source','medium','campaign','page']) <> '{}'
    or exists(select from jsonb_each_text(arrival) t where value is null or
      case when key='page' then value !~ '^/[a-z0-9/_-]{0,179}$'
      else value !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ][A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ._ -]{0,63}$' end
      or value ~ '[0-9]{9}')
  ) then raise check_violation; end if;
  insert into agenda_private.account_plans(owner_id,shared_at,arrival)
    values(account_id,now(),arrival) on conflict(owner_id) do nothing;
end $$;

-- A row lock serializes additions/imports and removals across devices.
-- There is deliberately no "replace everyone's list with my snapshot" action.
create function public.my_plans(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := agenda_private.organizer();
  op text := input->>'action';
  p agenda_private.account_plans;
  before_items text[];
  detail text;
  recording boolean;
begin
  if op='read' then
    select * into p from agenda_private.account_plans where owner_id=actor;
    return jsonb_build_object('saved',coalesce(p.saved,'{}'),'sharing',p.shared_at is not null);
  end if;
  if op is null or op not in ('consent','add','remove','view') then raise check_violation; end if;
  insert into agenda_private.account_plans(owner_id) values(actor) on conflict(owner_id) do nothing;
  select * into strict p from agenda_private.account_plans where owner_id=actor for update;
  before_items:=p.saved;
  recording:=p.shared_at is not null and (input->'record') is not distinct from 'true'::jsonb;
  if op='consent' then
    if input->'enabled'='true' then
      p.shared_at:=coalesce(p.shared_at,now());
    elsif input->'enabled'='false' then
      p.shared_at:=null; p.arrival:=null; p.activity:='[]';
      p.first_save:=null; p.returned:=null;
    else raise check_violation; end if;
  elsif op='add' then
    if jsonb_typeof(input->'items') is distinct from 'array' or jsonb_array_length(input->'items') not between 1 and 500
       or exists(select from jsonb_array_elements(input->'items') t where jsonb_typeof(value)<>'string'
         or (value#>>'{}') !~ '^[a-zA-Z0-9_-]{1,240}$') then raise check_violation; end if;
    select array(select value from jsonb_array_elements_text(input->'items') with ordinality
      where not value=any(p.saved) group by value order by min(ordinality)) || p.saved into p.saved;
    if cardinality(p.saved)>500 then raise sqlstate 'PT409'; end if;
    if p.saved<>before_items then
      detail:=case when jsonb_array_length(input->'items')=1 then p.saved[1]
        else (cardinality(p.saved)-cardinality(before_items))::text || ' importados' end;
      if recording then p.first_save:=coalesce(p.first_save,now()); end if;
    end if;
  elsif op='remove' then
    if coalesce(input->>'item','') !~ '^[a-zA-Z0-9_-]{1,240}$' then raise check_violation; end if;
    p.saved:=array_remove(p.saved,input->>'item');
    if p.saved<>before_items then detail:=input->>'item'; end if;
  elsif op='view' and recording then
    detail:=input->>'page';
    if coalesce(detail,'') !~ '^/(([a-z0-9_-]+/){0,2}[a-z0-9_-]+)?$' or length(detail)>180
       or detail ~ '[0-9]{9}' then raise check_violation; end if;
  end if;
  if recording and detail is not null then
    if p.first_save is not null and timezone('America/Guayaquil',now())::date >
      timezone('America/Guayaquil',p.first_save)::date then
      p.returned:=coalesce(p.returned,now());
    end if;
    if jsonb_array_length(p.activity)>=30 then p.activity:=p.activity - 29; end if;
    p.activity:=jsonb_build_array(jsonb_build_object('action',op,'detail',detail,'at',now())) || p.activity;
  end if;
  if op='consent' or before_items<>p.saved or (recording and detail is not null) then
    update agenda_private.account_plans set saved=p.saved, shared_at=p.shared_at, arrival=p.arrival,
      first_save=p.first_save, returned=p.returned, activity=p.activity where owner_id=actor;
  end if;
  return jsonb_build_object('saved',p.saved,'sharing',p.shared_at is not null);
end $$;

create function public.plan_accounts(page_number integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  actor uuid := agenda_private.organizer();
  first_day date := timezone('America/Guayaquil',now())::date - 27;
  since_at timestamptz := greatest((select min(started) from agenda_private.plan_visits),
    first_day::timestamp at time zone 'America/Guayaquil');
  result jsonb;
begin
  if not exists(select from agenda_private.editors where user_id=actor) then raise insufficient_privilege; end if;
  if page_number is null or page_number not between 0 and 100000 then raise check_violation; end if;
  with members as (
    select u.id,u.email,u.created_at,u.last_sign_in_at,
      exists(select from agenda_private.confirmed c where c.user_id=u.id and c.email=u.email) as verified
    from auth.users u where not coalesce(u.is_anonymous,false) and u.deleted_at is null and u.email is not null
      and not exists(select from agenda_private.editors e where e.user_id=u.id)
      and not exists(select from agenda_private.ticket_team t where t.user_id=u.id)
  ), cohort as (
    select m.id, p.shared_at, p.first_save,p.returned from members m
      left join agenda_private.account_plans p on p.owner_id=m.id where m.created_at>=since_at
  ), batch as (
    select * from members order by created_at desc, id limit 25 offset page_number*25
  )
  select jsonb_build_object(
    'total',(select count(*) from members), 'since',since_at,
    'visits',(select coalesce(sum(visits),0) from agenda_private.plan_visits where day>=first_day),
    'registered',(select count(*) from cohort), 'sharing',(select count(shared_at) from cohort),
    'saved',(select count(first_save) from cohort), 'returned',(select count(returned) from cohort),
    'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'email',m.email,'registered',m.created_at,'login',m.last_sign_in_at,'verified',m.verified,
      'sharing',p.shared_at is not null, 'arrival',p.arrival,
      'activity',coalesce(p.activity,'[]'),
      'favorites',case when p.shared_at is not null then
        array(select coalesce((select name from public.events where slug=s.item limit 1),s.item)
          from unnest(p.saved) with ordinality s(item,n) order by s.n)
        end
    ) order by m.created_at desc,m.id) from batch m left join agenda_private.account_plans p on p.owner_id=m.id),'[]')
  ) into result;
  return result;
end $$;

revoke all on function public.count_plan_visit(), public.record_plan_signup(uuid,jsonb),
 public.my_plans(jsonb), public.plan_accounts(integer) from public,anon,authenticated;
grant execute on function public.count_plan_visit(), public.record_plan_signup(uuid,jsonb) to anon;
grant execute on function public.my_plans(jsonb), public.plan_accounts(integer) to authenticated;
notify pgrst,'reload schema';
commit;
