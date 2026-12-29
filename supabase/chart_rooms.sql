-- TradeRoom live chart rooms. Demo data only; no live market data or trades.
create table public.chart_rooms (
  team_id uuid primary key references public.teams(id) on delete cascade,
  is_live boolean not null default false,
  timeframe text not null default '5m' check (timeframe in ('1m','5m','15m','1h')),
  visible_count smallint not null default 60 check (visible_count between 20 and 100),
  bar_index smallint not null default 135 check (bar_index between 100 and 239),
  bar_offset smallint not null default 0 check (bar_offset between 0 and 80),
  annotations jsonb not null default '[]'::jsonb,
  revision bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint chart_annotations_size check (
    case when jsonb_typeof(annotations) = 'array'
    then jsonb_array_length(annotations) <= 40 and octet_length(annotations::text) <= 24000
    else false end
  ),
  constraint chart_valid_window check (bar_offset <= bar_index - visible_count + 1)
);

alter table public.chart_rooms enable row level security;
revoke all on public.chart_rooms from anon, authenticated;
grant select on public.chart_rooms to authenticated;
grant update(is_live,timeframe,visible_count,bar_index,bar_offset,annotations) on public.chart_rooms to authenticated;

create policy chart_members_read on public.chart_rooms
for select to authenticated
using (
  exists (select 1 from public.teams t where t.id = team_id and t.educator_id = (select auth.uid()))
  or exists (select 1 from public.team_members m where m.team_id = chart_rooms.team_id and m.student_id = (select auth.uid()))
);

create policy chart_owner_update on public.chart_rooms
for update to authenticated
using (exists (select 1 from public.teams t where t.id = team_id and t.educator_id = (select auth.uid())))
with check (exists (select 1 from public.teams t where t.id = team_id and t.educator_id = (select auth.uid())));

-- Only a team-creation trigger can create the corresponding room.
create function private.create_team_chart_room()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and auth.uid() <> new.educator_id then
    raise exception 'Only the team owner can create the room';
  end if;
  insert into public.chart_rooms(team_id) values (new.id);
  return new;
end;
$$;
revoke all on function private.create_team_chart_room() from public, anon, authenticated;
create trigger traderoom_create_chart_room after insert on public.teams
for each row execute function private.create_team_chart_room();

insert into public.chart_rooms(team_id) select id from public.teams on conflict do nothing;

-- Stamp a monotonic revision so delayed messages and snapshots can be ignored.
create function private.stamp_chart_room()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_chart_room() from public, anon, authenticated;
create trigger traderoom_stamp_chart_room before update on public.chart_rooms
for each row execute function private.stamp_chart_room();

alter publication supabase_realtime add table public.chart_rooms;
