-- get_public_profile_meta (035) calls is_current_user_admin() for non-owner paths.
-- profiles_select_admin (028) uses the same helper in SELECT policies.
-- Anon must be able to EXECUTE it; the function returns false when auth.uid() is null.

grant execute on function public.is_current_user_admin() to anon;
