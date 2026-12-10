-- ==============================================================================
-- ReLink AI — Extended Campus Profile Details for Signup
-- ==============================================================================

alter table public.profiles
  add column if not exists campus_affiliation text not null default 'Student',
  add column if not exists department text not null default '',
  add column if not exists campus_id_last4 text not null default '',
  add column if not exists preferred_zone_id text not null default 'zone-student-union',
  add column if not exists notify_match_alerts boolean not null default true,
  add column if not exists notify_handoff_updates boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
