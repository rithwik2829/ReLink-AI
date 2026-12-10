/* @datacloud.settings
{
  "version": 1,
  "service": "BIG_QUERY",
  "connectionInfo": {
    "billingProjectId": "INHERIT"
  },
  "dialect": "GOOGLE_SQL"
}
*/

-- ==============================================================================
-- ReLink AI — Initial Postgres + pgvector Migration
-- ==============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- 1. Profiles (extends Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  role text not null default 'user' check (role in ('user', 'staff', 'admin')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Campus Zones & Staffed Pickup Desks
create table if not exists public.campus_zones (
  id text primary key,
  name text not null,
  building text not null,
  map_x double precision not null,
  map_y double precision not null,
  is_staffed_desk boolean not null default false,
  desk_hours text,
  is_demo boolean not null default false
);

-- 3. Lost & Found Items (public-safe fields only)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  reporter_id text not null,
  reporter_name text not null,
  type text not null check (type in ('lost', 'found')),
  status text not null default 'reported' check (
    status in ('reported', 'matched', 'verifying', 'verified', 'handed_over', 'closed')
  ),
  title text not null,
  category text not null check (
    category in ('electronics', 'keys', 'wallet_bag', 'clothing', 'accessories', 'books_notes', 'id_card', 'other')
  ),
  description text not null,
  attributes jsonb not null default '{}'::jsonb,
  photo_url text,
  zone_id text not null references public.campus_zones(id),
  pin_x double precision not null default 50,
  pin_y double precision not null default 50,
  occurred_at timestamptz not null,
  embedding vector(768),
  contains_id_redaction boolean not null default false,
  is_demo boolean not null default false,
  expires_at timestamptz not null default (now() + interval '45 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_type_status_idx on public.items (type, status);
create index if not exists items_zone_idx on public.items (zone_id);
create index if not exists items_embedding_idx on public.items using ivfflat (embedding vector_cosine_ops) with (lists = 50);

-- 4. Server-Only Finder Secrets (strictly isolated; NEVER readable from browser RLS)
create table if not exists public.item_secrets (
  item_id uuid primary key references public.items(id) on delete cascade,
  secret_detail text not null,
  created_at timestamptz not null default now()
);

-- 5. Candidate Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  lost_item_id uuid not null references public.items(id) on delete cascade,
  found_item_id uuid not null references public.items(id) on delete cascade,
  total_score double precision not null,
  score_breakdown jsonb not null,
  explanation text not null,
  status text not null default 'pending' check (
    status in ('pending', 'verifying', 'verified', 'rejected', 'handed_over', 'closed')
  ),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lost_item_id, found_item_id)
);

-- 6. Verification Challenges (server-graded ownership verification)
create table if not exists public.verification_challenges (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  claimant_id text not null,
  questions jsonb not null,
  attempts_used integer not null default 0,
  max_attempts integer not null default 3,
  cooldown_until timestamptz,
  last_score double precision,
  last_feedback text,
  status text not null default 'pending' check (status in ('pending', 'passed', 'failed', 'locked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (match_id)
);

-- 7. Safe Handoffs
create table if not exists public.handoffs (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade unique,
  desk_zone_id text not null references public.campus_zones(id),
  proposed_window text not null,
  pickup_code text not null,
  guidance jsonb not null default '[]'::jsonb,
  owner_message text not null,
  finder_message text not null,
  status text not null default 'proposed' check (status in ('proposed', 'scheduled', 'handed_over', 'closed')),
  confirmed_by_staff_name text,
  handed_over_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Multi-Agent Activity Timeline
create table if not exists public.agent_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  match_id uuid references public.matches(id) on delete set null,
  agent text not null check (agent in ('orchestrator', 'vision', 'matcher', 'verifier', 'handoff')),
  action text not null,
  rationale text not null,
  mode text not null default 'deterministic' check (mode in ('gemini', 'deterministic')),
  created_at timestamptz not null default now()
);

create index if not exists agent_events_item_idx on public.agent_events (item_id, created_at desc);

-- 9. Audit Logs (server-only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text not null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- Row Level Security (RLS)
-- ==============================================================================
alter table public.profiles enable row level security;
alter table public.campus_zones enable row level security;
alter table public.items enable row level security;
alter table public.item_secrets enable row level security;
alter table public.matches enable row level security;
alter table public.verification_challenges enable row level security;
alter table public.handoffs enable row level security;
alter table public.agent_events enable row level security;
alter table public.audit_logs enable row level security;

-- Campus zones & items are publicly readable (no private secrets live here)
drop policy if exists "Public read campus_zones" on public.campus_zones;
create policy "Public read campus_zones" on public.campus_zones for select using (true);

drop policy if exists "Public read items" on public.items;
create policy "Public read items" on public.items for select using (true);

drop policy if exists "Public read matches" on public.matches;
create policy "Public read matches" on public.matches for select using (true);

drop policy if exists "Public read agent_events" on public.agent_events;
create policy "Public read agent_events" on public.agent_events for select using (true);

-- Profiles: users read their own profile
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (auth.uid() = id);

-- item_secrets & audit_logs: NO client SELECT/INSERT/UPDATE/DELETE policies.
-- Only Next.js server route handlers using SUPABASE_SERVICE_ROLE_KEY may access them.

-- ==============================================================================
-- Vector Similarity RPC for Matcher Agent
-- ==============================================================================
create or replace function public.match_items_by_embedding(
  query_embedding vector(768),
  target_type text,
  match_limit integer default 12
)
returns table (
  id uuid,
  similarity double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    items.id,
    1 - (items.embedding <=> query_embedding) as similarity
  from public.items
  where items.type = target_type
    and items.status in ('reported', 'matched', 'verifying')
    and items.embedding is not null
  order by items.embedding <=> query_embedding
  limit match_limit;
$$;
