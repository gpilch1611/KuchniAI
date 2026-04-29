-- 013_planner_shopping_pantry.sql
-- Planner / shopping / pantry owner-scoped model + RLS.

create table if not exists meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null default 'default',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, title)
);

create table if not exists meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references meal_plans(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  day date not null,
  slot text not null check (slot in ('brk', 'lun', 'din')),
  recipe_id uuid null references recipes(id) on delete set null,
  recipe_snapshot jsonb not null default '{}'::jsonb,
  planned_portions numeric(8,2) not null default 3 check (planned_portions > 0),
  is_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, day, slot)
);

create table if not exists meal_plan_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  week_start date not null,
  payload jsonb not null default '{}'::jsonb,
  saved_at timestamptz not null default now(),
  unique (user_id, week_start)
);

create table if not exists shopping_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null default 'default',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, title)
);

create table if not exists shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references shopping_lists(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  recipe_id uuid null references recipes(id) on delete set null,
  recipe_snapshot jsonb not null default '{}'::jsonb,
  item_key text not null,
  is_checked boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (list_id, item_key)
);

create table if not exists pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  source_id text not null default '',
  name text not null,
  amount numeric(10,2) not null default 0,
  unit text not null default '',
  status text not null default 'have' check (status in ('have', 'low', 'out')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, source_id)
);

create index if not exists idx_meal_plans_user_id on meal_plans(user_id);
create index if not exists idx_meal_plan_entries_plan_day on meal_plan_entries(plan_id, day);
create index if not exists idx_meal_plan_entries_user_day on meal_plan_entries(user_id, day);
create index if not exists idx_meal_plan_history_user_week on meal_plan_history(user_id, week_start desc);
create index if not exists idx_shopping_lists_user_id on shopping_lists(user_id);
create index if not exists idx_shopping_list_items_list_pos on shopping_list_items(list_id, position, created_at);
create index if not exists idx_pantry_items_user_status on pantry_items(user_id, status, name);

alter table meal_plans enable row level security;
alter table meal_plan_entries enable row level security;
alter table meal_plan_history enable row level security;
alter table shopping_lists enable row level security;
alter table shopping_list_items enable row level security;
alter table pantry_items enable row level security;

drop policy if exists "meal_plans_select_own" on meal_plans;
create policy "meal_plans_select_own" on meal_plans
for select using (auth.uid() = user_id);
drop policy if exists "meal_plans_insert_own" on meal_plans;
create policy "meal_plans_insert_own" on meal_plans
for insert with check (auth.uid() = user_id);
drop policy if exists "meal_plans_update_own" on meal_plans;
create policy "meal_plans_update_own" on meal_plans
for update using (auth.uid() = user_id);
drop policy if exists "meal_plans_delete_own" on meal_plans;
create policy "meal_plans_delete_own" on meal_plans
for delete using (auth.uid() = user_id);

drop policy if exists "meal_plan_entries_select_own" on meal_plan_entries;
create policy "meal_plan_entries_select_own" on meal_plan_entries
for select using (auth.uid() = user_id);
drop policy if exists "meal_plan_entries_insert_own" on meal_plan_entries;
create policy "meal_plan_entries_insert_own" on meal_plan_entries
for insert with check (auth.uid() = user_id);
drop policy if exists "meal_plan_entries_update_own" on meal_plan_entries;
create policy "meal_plan_entries_update_own" on meal_plan_entries
for update using (auth.uid() = user_id);
drop policy if exists "meal_plan_entries_delete_own" on meal_plan_entries;
create policy "meal_plan_entries_delete_own" on meal_plan_entries
for delete using (auth.uid() = user_id);

drop policy if exists "meal_plan_history_select_own" on meal_plan_history;
create policy "meal_plan_history_select_own" on meal_plan_history
for select using (auth.uid() = user_id);
drop policy if exists "meal_plan_history_insert_own" on meal_plan_history;
create policy "meal_plan_history_insert_own" on meal_plan_history
for insert with check (auth.uid() = user_id);
drop policy if exists "meal_plan_history_update_own" on meal_plan_history;
create policy "meal_plan_history_update_own" on meal_plan_history
for update using (auth.uid() = user_id);
drop policy if exists "meal_plan_history_delete_own" on meal_plan_history;
create policy "meal_plan_history_delete_own" on meal_plan_history
for delete using (auth.uid() = user_id);

drop policy if exists "shopping_lists_select_own" on shopping_lists;
create policy "shopping_lists_select_own" on shopping_lists
for select using (auth.uid() = user_id);
drop policy if exists "shopping_lists_insert_own" on shopping_lists;
create policy "shopping_lists_insert_own" on shopping_lists
for insert with check (auth.uid() = user_id);
drop policy if exists "shopping_lists_update_own" on shopping_lists;
create policy "shopping_lists_update_own" on shopping_lists
for update using (auth.uid() = user_id);
drop policy if exists "shopping_lists_delete_own" on shopping_lists;
create policy "shopping_lists_delete_own" on shopping_lists
for delete using (auth.uid() = user_id);

drop policy if exists "shopping_list_items_select_own" on shopping_list_items;
create policy "shopping_list_items_select_own" on shopping_list_items
for select using (auth.uid() = user_id);
drop policy if exists "shopping_list_items_insert_own" on shopping_list_items;
create policy "shopping_list_items_insert_own" on shopping_list_items
for insert with check (auth.uid() = user_id);
drop policy if exists "shopping_list_items_update_own" on shopping_list_items;
create policy "shopping_list_items_update_own" on shopping_list_items
for update using (auth.uid() = user_id);
drop policy if exists "shopping_list_items_delete_own" on shopping_list_items;
create policy "shopping_list_items_delete_own" on shopping_list_items
for delete using (auth.uid() = user_id);

drop policy if exists "pantry_items_select_own" on pantry_items;
create policy "pantry_items_select_own" on pantry_items
for select using (auth.uid() = user_id);
drop policy if exists "pantry_items_insert_own" on pantry_items;
create policy "pantry_items_insert_own" on pantry_items
for insert with check (auth.uid() = user_id);
drop policy if exists "pantry_items_update_own" on pantry_items;
create policy "pantry_items_update_own" on pantry_items
for update using (auth.uid() = user_id);
drop policy if exists "pantry_items_delete_own" on pantry_items;
create policy "pantry_items_delete_own" on pantry_items
for delete using (auth.uid() = user_id);
