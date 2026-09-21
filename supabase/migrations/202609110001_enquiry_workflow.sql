alter type public.lead_status add value if not exists 'assigned';
alter type public.lead_status add value if not exists 'in_discussion';
alter type public.lead_status add value if not exists 'converted';
alter type public.lead_status add value if not exists 'spam';

alter table public.enquiries
  add column if not exists enquiry_category text not null default 'general',
  add column if not exists priority text not null default 'normal',
  add column if not exists assigned_team text not null default 'customer-care',
  add column if not exists assigned_to text,
  add column if not exists next_follow_up timestamptz,
  add column if not exists last_contacted_at timestamptz;

alter table public.enquiries
  drop constraint if exists enquiries_priority_check,
  add constraint enquiries_priority_check check (priority in ('low', 'normal', 'high', 'urgent'));

create index if not exists enquiries_category_created_idx on public.enquiries (enquiry_category, created_at desc);
create index if not exists enquiries_assignment_status_idx on public.enquiries (assigned_team, status, created_at desc);
create index if not exists enquiries_follow_up_idx on public.enquiries (next_follow_up)
  where next_follow_up is not null;

create or replace function public.set_enquiry_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_enquiry_updated_at on public.enquiries;
create trigger set_enquiry_updated_at before update on public.enquiries
for each row execute function public.set_enquiry_updated_at();
