-- Allow admins to read and insert shop entitlements for any user (support / moderation).
-- DELETE already allowed for admin in 009_shop_entitlements.sql.
-- Guard: some databases may apply migrations out of order or lack 009; skip safely until user_perks exists.

DO $$
BEGIN
  IF to_regclass('public.user_perks') IS NOT NULL THEN
    DROP POLICY IF EXISTS "user_perks_select_admin" ON public.user_perks;
    CREATE POLICY "user_perks_select_admin" ON public.user_perks
      FOR SELECT USING (public.is_current_user_admin());

    DROP POLICY IF EXISTS "user_perks_insert_admin" ON public.user_perks;
    CREATE POLICY "user_perks_insert_admin" ON public.user_perks
      FOR INSERT WITH CHECK (public.is_current_user_admin());
  END IF;
END $$;
