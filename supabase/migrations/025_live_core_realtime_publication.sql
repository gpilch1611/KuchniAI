-- Live Core: include recipes/interactions + planner/pantry tables in realtime publication.

ALTER TABLE recipes REPLICA IDENTITY FULL;
ALTER TABLE recipe_likes REPLICA IDENTITY FULL;
ALTER TABLE recipe_ratings REPLICA IDENTITY FULL;
ALTER TABLE recipe_comments REPLICA IDENTITY FULL;
ALTER TABLE meal_plans REPLICA IDENTITY FULL;
ALTER TABLE meal_plan_entries REPLICA IDENTITY FULL;
ALTER TABLE meal_plan_history REPLICA IDENTITY FULL;
ALTER TABLE shopping_lists REPLICA IDENTITY FULL;
ALTER TABLE pantry_items REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'recipes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE recipes;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'recipe_likes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE recipe_likes;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'recipe_ratings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE recipe_ratings;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'recipe_comments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE recipe_comments;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'meal_plans'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE meal_plans;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'meal_plan_entries'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE meal_plan_entries;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'meal_plan_history'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE meal_plan_history;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'shopping_lists'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE shopping_lists;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'pantry_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE pantry_items;
  END IF;
END $$;

