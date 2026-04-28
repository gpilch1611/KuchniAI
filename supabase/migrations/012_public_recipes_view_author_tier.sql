-- ============================================================
-- VIEW: public recipes with author tier included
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
  )                                                            as comments
from recipes r
join profiles p on r.author_id = p.id
where r.is_published = true;
