-- All portal data access goes through the server. Preserve existing service grants.
alter table public.enquiries enable row level security;
alter table public.tds_downloads enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.lead_activities enable row level security;
alter table public.request_rate_limits enable row level security;

revoke all privileges on table
  public.enquiries, public.tds_downloads, public.admin_profiles,
  public.admin_sessions, public.lead_activities, public.request_rate_limits
from public, anon, authenticated;

revoke all on function public.check_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
