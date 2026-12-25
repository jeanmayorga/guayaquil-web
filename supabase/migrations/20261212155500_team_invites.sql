begin;
-- La invitación es privada, de un solo uso y se vincula al id y al correo
-- originales. La confirmación automática al registrar una cuenta no la consume.
create table agenda_private.team_invites(
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  editorial boolean not null default false,
  tickets boolean not null default false,
  check (editorial or tickets)
);
alter table agenda_private.team_invites enable row level security;
revoke all on agenda_private.team_invites from public, anon, authenticated;

create function agenda_private.accept_team_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare invitation agenda_private.team_invites;
begin
 delete from agenda_private.team_invites i
 using auth.users u
 where i.user_id = new.user_id and u.id = i.user_id and i.email = new.email
   and u.email = new.email and u.email_confirmed_at is not null
 returning i.* into invitation;
 if invitation.editorial then
   insert into agenda_private.editors values(new.user_id) on conflict do nothing;
 end if;
 if invitation.tickets then
   insert into agenda_private.ticket_team values(new.user_id) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function agenda_private.accept_team_invite() from public, anon, authenticated;
create trigger activate_invitation after insert or update on agenda_private.confirmed
 for each row execute function agenda_private.accept_team_invite();
commit;
