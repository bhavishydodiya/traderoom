-- TradeRoom core MVP: authentication and free teams.
-- Trial, paid membership and payment tables are intentionally deferred.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 100),
  role text not null check (role in ('student','educator')),
  created_at timestamptz not null default now()
);
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  educator_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);
create index teams_educator_idx on public.teams(educator_id);
create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(team_id, student_id)
);
create index team_members_student_idx on public.team_members(student_id);

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
revoke all on public.profiles, public.teams, public.team_members from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert on public.teams to authenticated;
grant select, insert, delete on public.team_members to authenticated;

-- The self-selected account type is accepted only at signup, limited to two roles.
-- It is stored in a protected database row, not mutable JWT user_metadata.
create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,full_name,role)
  values (
    new.id,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'),''),'Trader'),100),
    case when new.raw_user_meta_data ->> 'role' = 'educator' then 'educator' else 'student' end
  );
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger traderoom_new_user after insert on auth.users
for each row execute function private.handle_new_user();

create policy profiles_own_read on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy teams_directory on public.teams for select to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

create policy teams_educator_create on public.teams for insert to authenticated
with check (
  educator_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'educator')
);

create policy members_student_or_owner_read on public.team_members for select to authenticated
using (
  student_id = (select auth.uid())
  or exists (select 1 from public.teams t where t.id = team_id and t.educator_id = (select auth.uid()))
);
create policy members_student_join on public.team_members for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')
);
create policy members_student_leave on public.team_members for delete to authenticated
using (student_id = (select auth.uid()));
