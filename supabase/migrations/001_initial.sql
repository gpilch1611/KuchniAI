-- ============================================================
-- KuchniAI — Initial Schema
-- ============================================================

-- PROFILES (extends auth.users)
create table profiles (
  id            uuid references auth.users(id) on delete cascade primary key,
  username      text unique not null,
  is_admin      boolean default false,
  is_banned     boolean default false,
  tier          text default 'free' check (tier in ('free','newsletter','basic','premium','family')),
  newsletter    boolean default false,
  notif_seen_at bigint default 0,
  stripe_customer_id text,
  created_at    timestamptz default now()
);

-- RECIPES
create table recipes (
  id            uuid primary key default gen_random_uuid(),
  author_id     uuid references profiles(id) on delete cascade not null,
  author_name   text not null,
  title         text not null,
  title_en      text,
  meat_type     text not null,
  flavor        text not null,
  time_minutes  int not null,
  portions      int not null default 3,
  calories      int,
  protein       int,
  carbs         int,
  fat           int,
  photo         text,          -- base64 data URL; migrate to Supabase Storage later
  tags          text[] default '{}',
  ingredients   jsonb not null default '[]',
  steps         text[] not null default '{}',
  is_published  boolean default false,
  private_rating int check (private_rating between 1 and 10),
  notes         text default '',
  published_at  timestamptz,
  created_at    timestamptz default now()
);

-- RECIPE LIKES (junction)
create table recipe_likes (
  recipe_id uuid references recipes(id) on delete cascade,
  user_id   uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (recipe_id, user_id)
);

-- RECIPE RATINGS — public, per-user (1-10)
create table recipe_ratings (
  recipe_id  uuid references recipes(id) on delete cascade,
  user_id    uuid references profiles(id) on delete cascade,
  rating     int not null check (rating between 1 and 10),
  updated_at timestamptz default now(),
  primary key (recipe_id, user_id)
);

-- RECIPE COMMENTS
create table recipe_comments (
  id         uuid primary key default gen_random_uuid(),
  recipe_id  uuid references recipes(id) on delete cascade not null,
  user_id    uuid references profiles(id) on delete cascade not null,
  user_name  text not null,
  text       text not null,
  created_at timestamptz default now()
);

-- FAVORITES
create table favorites (
  user_id    uuid references profiles(id) on delete cascade,
  recipe_id  uuid references recipes(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, recipe_id)
);

-- AI USAGE (reset daily)
create table ai_usage (
  user_id      uuid references profiles(id) on delete cascade primary key,
  date         text not null,   -- YYYY-MM-DD
  count        int default 0,
  last_used    bigint default 0,
  reward_count int default 0
);

-- AI HISTORY (last 20 per user — enforced in app)
create table ai_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references profiles(id) on delete cascade not null,
  recipe_id  uuid references recipes(id) on delete set null,
  title      text not null,
  created_at timestamptz default now()
);

-- FAMILY CHAT
create table family_chat (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references profiles(id) on delete cascade not null,
  user_name  text not null,
  text       text not null,
  created_at timestamptz default now()
);

-- FAMILY COLLECTIONS
create table family_collections (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  created_by   uuid references profiles(id) on delete cascade not null,
  creator_name text not null,
  created_at   timestamptz default now()
);

-- FAMILY COLLECTION → RECIPE (junction)
create table family_collection_recipes (
  collection_id uuid references family_collections(id) on delete cascade,
  recipe_id     uuid references recipes(id) on delete cascade,
  added_at      timestamptz default now(),
  primary key (collection_id, recipe_id)
);

-- FAMILY SHARED RECIPES (each recipe shared to family space once)
create table family_shared_recipes (
  id            uuid primary key default gen_random_uuid(),
  recipe_id     uuid references recipes(id) on delete cascade not null,
  shared_by     uuid references profiles(id) on delete cascade not null,
  shared_by_name text not null,
  shared_at     timestamptz default now(),
  unique (recipe_id)
);

-- INVITE CODES (FAM-XXXXXX)
create table invite_codes (
  id           uuid primary key default gen_random_uuid(),
  code         text unique not null,
  created_by   uuid references profiles(id) on delete cascade not null,
  creator_name text not null,
  used_by      uuid references profiles(id) on delete set null,
  used_at      timestamptz,
  created_at   timestamptz default now()
);

-- ============================================================
-- AUTO-CREATE PROFILE ON USER SIGNUP
-- ============================================================
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  is_first boolean;
begin
  select count(*) = 0 into is_first from profiles;
  insert into profiles (id, username, is_admin, tier, newsletter)
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    is_first,
    case
      when (new.raw_user_meta_data->>'newsletter')::boolean = true then 'newsletter'
      else 'free'
    end,
    coalesce((new.raw_user_meta_data->>'newsletter')::boolean, false)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- HELPER: get email by username (used for username-based login)
-- ============================================================
create or replace function get_email_by_username(uname text)
returns text language sql security definer as $$
  select u.email
  from auth.users u
  join profiles p on p.id = u.id
  where p.username = uname
  limit 1;
$$;

-- ============================================================
-- VIEW: public recipes with aggregated likes / ratings / comments
-- (returns same shape the React components expect)
-- ============================================================
create or replace view public_recipes_view as
select
  r.id,
  r.author_id,
  p.username                                                   as "authorName",
  r.title,
  r.title_en                                                   as "titleEN",
  r.meat_type                                                  as "meatType",
  r.flavor,
  r.time_minutes                                               as "timeMinutes",
  r.portions,
  r.calories,
  r.protein,
  r.carbs,
  r.fat,
  r.photo,
  r.tags,
  r.ingredients,
  r.steps,
  r.published_at                                               as "publishedAt",
  r.created_at                                                 as "createdAt",
  coalesce(
    (select array_agg(rl.user_id::text)
     from recipe_likes rl where rl.recipe_id = r.id),
    array[]::text[]
  )                                                            as likes,
  coalesce(
    (select jsonb_object_agg(rr.user_id::text, rr.rating)
     from recipe_ratings rr where rr.recipe_id = r.id),
    '{}'::jsonb
  )                                                            as ratings,
  coalesce(
    (select jsonb_agg(
       jsonb_build_object(
         'id',        rc.id,
         'userId',    rc.user_id,
         'userName',  rc.user_name,
         'text',      rc.text,
         'createdAt', rc.created_at
       ) order by rc.created_at
     ) from recipe_comments rc where rc.recipe_id = r.id),
    '[]'::jsonb
  )                                                            as comments
from recipes r
join profiles p on r.author_id = p.id
where r.is_published = true;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles                enable row level security;
alter table recipes                 enable row level security;
alter table recipe_likes            enable row level security;
alter table recipe_ratings          enable row level security;
alter table recipe_comments         enable row level security;
alter table favorites               enable row level security;
alter table ai_usage                enable row level security;
alter table ai_history              enable row level security;
alter table family_chat             enable row level security;
alter table family_collections      enable row level security;
alter table family_collection_recipes enable row level security;
alter table family_shared_recipes   enable row level security;
alter table invite_codes            enable row level security;

-- PROFILES
create policy "profiles_read_all"    on profiles for select using (true);
create policy "profiles_update_own"  on profiles for update using (auth.uid() = id);
create policy "profiles_update_admin" on profiles for update using (
  exists (select 1 from profiles where id = auth.uid() and is_admin)
);

-- RECIPES: owner sees all his own; everyone sees published; family + admin see family-shared
create policy "recipes_select" on recipes for select using (
  author_id = auth.uid()
  or is_published = true
  or exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "recipes_insert" on recipes for insert with check (auth.uid() = author_id);
create policy "recipes_update_own"   on recipes for update using (author_id = auth.uid());
create policy "recipes_update_admin" on recipes for update using (
  exists (select 1 from profiles where id = auth.uid() and is_admin)
);
create policy "recipes_delete_own"   on recipes for delete using (author_id = auth.uid());
create policy "recipes_delete_admin" on recipes for delete using (
  exists (select 1 from profiles where id = auth.uid() and is_admin)
);

-- LIKES
create policy "likes_read"   on recipe_likes for select using (true);
create policy "likes_insert" on recipe_likes for insert with check (auth.uid() = user_id);
create policy "likes_delete" on recipe_likes for delete using (auth.uid() = user_id);

-- RATINGS
create policy "ratings_read"   on recipe_ratings for select using (true);
create policy "ratings_insert" on recipe_ratings for insert with check (auth.uid() = user_id);
create policy "ratings_update" on recipe_ratings for update using (auth.uid() = user_id);
create policy "ratings_delete" on recipe_ratings for delete using (auth.uid() = user_id);

-- COMMENTS
create policy "comments_read"         on recipe_comments for select using (true);
create policy "comments_insert"       on recipe_comments for insert with check (auth.uid() = user_id);
create policy "comments_delete_own"   on recipe_comments for delete using (auth.uid() = user_id);
create policy "comments_delete_admin" on recipe_comments for delete using (
  exists (select 1 from profiles where id = auth.uid() and is_admin)
);

-- FAVORITES (owner only)
create policy "favorites_own" on favorites using (auth.uid() = user_id);
create policy "favorites_insert" on favorites for insert with check (auth.uid() = user_id);

-- AI USAGE / HISTORY (owner only)
create policy "ai_usage_own"   on ai_usage   using (auth.uid() = user_id);
create policy "ai_usage_insert" on ai_usage  for insert with check (auth.uid() = user_id);
create policy "ai_history_own" on ai_history using (auth.uid() = user_id);
create policy "ai_history_insert" on ai_history for insert with check (auth.uid() = user_id);

-- FAMILY (tier = family or admin)
create policy "family_chat_read" on family_chat for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_chat_insert" on family_chat for insert with check (
  auth.uid() = user_id and
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_cols_read" on family_collections for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_cols_insert" on family_collections for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_col_recipes_read" on family_collection_recipes for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_col_recipes_insert" on family_collection_recipes for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_shared_read" on family_shared_recipes for select using (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);
create policy "family_shared_insert" on family_shared_recipes for insert with check (
  exists (select 1 from profiles where id = auth.uid() and (tier = 'family' or is_admin))
);

-- INVITE CODES (admin creates; anyone can read to verify code)
create policy "invite_codes_admin_all" on invite_codes using (
  exists (select 1 from profiles where id = auth.uid() and is_admin)
);
create policy "invite_codes_read_for_redeem" on invite_codes for select using (true);

-- ============================================================
-- INDEXES (performance)
-- ============================================================
create index on recipes (author_id);
create index on recipes (is_published) where is_published = true;
create index on recipe_likes (recipe_id);
create index on recipe_ratings (recipe_id);
create index on recipe_comments (recipe_id);
create index on recipe_comments (created_at);
create index on favorites (user_id);
create index on ai_history (user_id, created_at desc);
create index on family_chat (created_at);
create index on family_shared_recipes (shared_at desc);
