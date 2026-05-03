-- JOIN w public_recipes_view wymaga widoczności wiersza profiles autora przepisu.
-- Po 027 (tylko profiles_select_own + admin) anon i obcy nie widzą cudzych profiles →
-- brak profile_meta w widoku / „basic” motywy na kartach i w hero z feedu.
-- Ta polityka OR-uje się z „own”: można czytać profil autora, który ma ≥1 opublikowany przepis.

drop policy if exists "profiles_select_published_authors" on public.profiles;

create policy "profiles_select_published_authors" on public.profiles
for select using (
  not coalesce(profiles.is_banned, false)
  and exists (
    select 1
    from public.recipes r
    where r.author_id = profiles.id
      and coalesce(r.is_published, false) = true
  )
);
