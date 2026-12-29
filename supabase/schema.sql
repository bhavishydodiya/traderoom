-- TradeRoom initial schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','educator','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  educator_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  status text not null default 'trial' check (status in ('trial','active','expired','cancelled','suspended')),
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '3 days'),
  created_at timestamptz not null default now(),
  unique(student_id, team_id)
);

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.memberships enable row level security;

create policy "Users can read own profile" on public.profiles
for select to authenticated using (id = auth.uid());
create policy "Users can update own profile" on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Teams are readable by authenticated users" on public.teams
for select to authenticated using (true);
create policy "Educators can create their own teams" on public.teams
for insert to authenticated with check (educator_id = auth.uid());
create policy "Educators can update their own teams" on public.teams
for update to authenticated using (educator_id = auth.uid()) with check (educator_id = auth.uid());

create policy "Students can read their memberships" on public.memberships
for select to authenticated using (student_id = auth.uid());
-- Membership creation, trial anti-abuse, payment verification and role changes
-- must be implemented through trusted server-side functions before public launch.
