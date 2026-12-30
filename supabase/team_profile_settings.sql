-- TradeRoom: names are editable only by their owners; member names are
-- returned exclusively to the owner of the corresponding educator team.
grant update (full_name) on public.profiles to authenticated;
create policy profiles_own_name_update on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()) and char_length(btrim(full_name)) between 1 and 100);

grant update (name) on public.teams to authenticated;
create policy teams_owner_name_update on public.teams
for update to authenticated
using (
  educator_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'educator')
)
with check (
  educator_id = (select auth.uid())
  and char_length(btrim(name)) between 1 and 100
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'educator')
);

-- Keep the RLS-bypassing lookup in a non-exposed schema. Its explicit
-- ownership and role checks are essential; the public RPC is invoker-only.
create function private.owned_team_roster()
returns table(team_id uuid, student_id uuid, full_name text, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.team_id, m.student_id, p.full_name, m.joined_at
    from public.team_members m
    join public.teams t on t.id = m.team_id
    join public.profiles p on p.id = m.student_id
    join public.profiles owner on owner.id = t.educator_id
   where t.educator_id = (select auth.uid()) and owner.role = 'educator'
   order by m.team_id, m.joined_at, m.student_id
$$;
revoke all on function private.owned_team_roster() from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.owned_team_roster() to authenticated;

create function public.owned_team_roster()
returns table(team_id uuid, student_id uuid, full_name text, joined_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select r.team_id, r.student_id, r.full_name, r.joined_at
  from private.owned_team_roster() r
$$;
revoke all on function public.owned_team_roster() from public, anon, authenticated;
grant execute on function public.owned_team_roster() to authenticated;
