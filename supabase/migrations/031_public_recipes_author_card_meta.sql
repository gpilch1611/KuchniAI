-- ============================================================
-- VIEW: public recipes — author card chrome (cosmetic subset of profile_meta)
-- authorCardMeta MUST be last: CREATE OR REPLACE VIEW cannot insert columns mid-list (42P16).
-- ============================================================
create or replace view public_recipes_view as
select
  r.id,
  r.author_id,
  p.username                                                   as "authorName",
  p.tier                                                       as "authorTier",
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
  )                                                            as comments,
  jsonb_build_object(
    'profileTheme',  coalesce(nullif(trim(coalesce(p.profile_meta->>'profileTheme', '')), ''), 'none'),
    'frameStyle',    coalesce(nullif(trim(coalesce(p.profile_meta->>'frameStyle', '')), ''), 'none'),
    'accentStyle',   coalesce(nullif(trim(coalesce(p.profile_meta->>'accentStyle', '')), ''), 'none'),
    'color',         coalesce(nullif(trim(coalesce(p.profile_meta->>'color', '')), ''), '#f59e0b'),
    'animation',     coalesce(nullif(trim(coalesce(p.profile_meta->>'animation', '')), ''), 'none'),
    'profileEmblem', coalesce(nullif(trim(coalesce(p.profile_meta->>'profileEmblem', '')), ''), 'none'),
    'avatar',        left(coalesce(nullif(trim(coalesce(p.profile_meta->>'avatar', '')), ''), '👨‍🍳'), 24)
  )                                                            as "authorCardMeta"
from recipes r
join profiles p on r.author_id = p.id
where r.is_published = true;
