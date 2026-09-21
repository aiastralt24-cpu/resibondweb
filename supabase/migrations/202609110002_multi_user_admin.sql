create type public.admin_role as enum ('super_admin', 'manager', 'agent', 'viewer');

create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  role public.admin_role not null default 'agent',
  team text not null default 'customer-care'
    check (team in ('customer-care', 'technical', 'sales', 'distribution', 'quality')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  user_id uuid not null references public.admin_profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen_at timestamptz not null default now(),
  ip_address text,
  user_agent text,
  revoked_at timestamptz
);

create table public.lead_activities (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  lead_type text not null check (lead_type in ('enquiries', 'tds_downloads')),
  lead_id uuid not null,
  actor_user_id uuid references public.admin_profiles(user_id) on delete set null,
  actor_name text not null,
  action text not null check (char_length(action) between 2 and 80),
  changes jsonb not null default '{}'::jsonb
);

create table public.request_rate_limits (
  bucket_key text primary key,
  request_count integer not null default 1 check (request_count > 0),
  window_started_at timestamptz not null default now()
);

create index admin_profiles_role_team_idx on public.admin_profiles (active, role, team);
create index admin_sessions_user_id_idx on public.admin_sessions (user_id);
create index admin_sessions_active_token_idx on public.admin_sessions (token_hash, expires_at) where revoked_at is null;
create index lead_activities_lead_idx on public.lead_activities (lead_type, lead_id, created_at desc);
create index lead_activities_actor_idx on public.lead_activities (actor_user_id, created_at desc);

alter table public.admin_profiles enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.lead_activities enable row level security;
alter table public.request_rate_limits enable row level security;

-- No client policies are intentionally defined. The portal uses server-side,
-- authenticated routes and the service role; the service-role key is never sent
-- to the browser.

revoke all on public.admin_profiles from anon, authenticated;
revoke all on public.admin_sessions from anon, authenticated;
revoke all on public.lead_activities from anon, authenticated;
revoke all on public.request_rate_limits from anon, authenticated;

create or replace function public.check_rate_limit(p_bucket_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  insert into public.request_rate_limits (bucket_key, request_count, window_started_at)
  values (p_bucket_key, 1, now())
  on conflict (bucket_key) do update
  set request_count = case
        when public.request_rate_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then 1
        else public.request_rate_limits.request_count + 1
      end,
      window_started_at = case
        when public.request_rate_limits.window_started_at < now() - make_interval(secs => p_window_seconds) then now()
        else public.request_rate_limits.window_started_at
      end
  returning request_count into current_count;
  return current_count <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

create or replace function public.set_admin_profile_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_admin_profile_updated_at before update on public.admin_profiles
for each row execute function public.set_admin_profile_updated_at();
