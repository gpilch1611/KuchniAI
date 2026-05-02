-- Phase 2: public recipe photo bucket (path = userId/recipeId.ext) + Realtime for shopping items.

-- ── Storage bucket (images served via public URL; write restricted to owner folder) ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'recipe-photos',
  'recipe-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS recipe_photos_public_read ON storage.objects;
CREATE POLICY recipe_photos_public_read ON storage.objects FOR SELECT
  USING (bucket_id = 'recipe-photos');

DROP POLICY IF EXISTS recipe_photos_insert_own ON storage.objects;
CREATE POLICY recipe_photos_insert_own ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'recipe-photos'
    AND coalesce((storage.foldername(name))[1], '') = auth.uid()::text
  );

DROP POLICY IF EXISTS recipe_photos_update_own ON storage.objects;
CREATE POLICY recipe_photos_update_own ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'recipe-photos'
    AND coalesce((storage.foldername(name))[1], '') = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'recipe-photos'
    AND coalesce((storage.foldername(name))[1], '') = auth.uid()::text
  );

DROP POLICY IF EXISTS recipe_photos_delete_own ON storage.objects;
CREATE POLICY recipe_photos_delete_own ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'recipe-photos'
    AND coalesce((storage.foldername(name))[1], '') = auth.uid()::text
  );

-- ── Realtime: shopping list rows (multi-device / second tab) ──
ALTER TABLE shopping_list_items REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'shopping_list_items'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE shopping_list_items;
  END IF;
END $$;
