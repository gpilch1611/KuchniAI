-- 006_moderation.sql
-- Backend moderation: moderators + reports.

create table if not exists moderators (
  user_id uuid primary key references profiles(id) on delete cascade,
  granted_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  target_id text,
  target_name text,
  reason text,
  text text,
  reporter_id uuid references profiles(id) on delete set null,
  reporter_name text not null default '',
  status text not null default 'pending' check (status in ('pending','resolved')),
  resolved_by uuid references profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status_created on reports(status, created_at desc);
create index if not exists idx_reports_created on reports(created_at desc);

alter table moderators enable row level security;
alter table reports enable row level security;

drop policy if exists "moderators_read_all" on moderators;
create policy "moderators_read_all" on moderators for select using (true);

drop policy if exists "moderators_admin_manage" on moderators;
create policy "moderators_admin_manage" on moderators for all using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
) with check (
  exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);

drop policy if exists "reports_insert_auth" on reports;
create policy "reports_insert_auth" on reports for insert
with check (auth.uid() = reporter_id);

drop policy if exists "reports_read_staff" on reports;
create policy "reports_read_staff" on reports for select using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
  or exists (select 1 from moderators m where m.user_id = auth.uid())
);

drop policy if exists "reports_update_staff" on reports;
create policy "reports_update_staff" on reports for update using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
  or exists (select 1 from moderators m where m.user_id = auth.uid())
);

drop policy if exists "reports_delete_staff" on reports;
create policy "reports_delete_staff" on reports for delete using (
  exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin)
);
