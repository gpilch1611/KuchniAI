# Pełny audyt KuchniAI — raport wykonawczy

Data opracowania: 2026-05-01. Zakres: kod w repozytorium (React/Vite, Supabase, Edge Functions, migracje). Ten dokument realizuje plan audytu: inwentaryzację powierzchni UI, macierz testów, RLS/bezpieczeństwo, UX/a11y oraz dług techniczny — bez modyfikacji pliku planu.

---

## Executive summary

| Obszar         | Największe ryzyko                                                                                                                       | Krótka ocena                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Architektura   | Monolit `KuchniAI.jsx` (~4858 linii) koncentruje routing widoków, profile, społeczność, część modalnej logiki i setki symboli tłumaczeń | Utrzymanie i regresje są kosztowne; refaktoryzacja warstwowa jest długoterminowym priorytetem |
| Bezpieczeństwo | Polityka `profiles_read_all` (SELECT dla wszystkich) + potencjalnie wrażliwe meta w profilach                                           | Wymaga przeglądu modelu prywatności i ewentualnego podziału kolumn / widoków                  |
| Produkty       | Duplikacja niektórych modali profilu vs `ModalHost`                                                                                     | Użytkownik może widzieć ten sam typ okna z dwóch ścieżek                                      |
| Płatności      | Webhook Stripe bez trwałej deduplikacji po `event.id`                                                                                   | Aktualizacje są częściowo idempotentne po polach `tier`, ale warto rozważyć log zdarzeń       |
| Jakość         | Playwright obejmuje tylko „shell + tytuł”                                                                                               | Brak automatycznego pokrycia auth, checkout, social, AI                                       |
| UX/a11y        | Działa `inert` na shell przy overlayach; Escape stack jest bogaty; desktop nav bez `aria-current`                                       | Spójność a11y między mobile a desktop                                                         |

**Rekomendacja kolejki (wysoki → niski wpływ):** (1) ~~przegląd RLS profili~~ — migracje `027` / `028` + RPC publiczne w repo (wdrożyć na Supabase), (2) ~~rozszerzenie smoke E2E gość~~ — `tests/e2e/app-smoke.spec.js` (2026-05-02), (3) redukcja monolitu przez wyekstrahowanie widoków/modali, (4) ~~CORS na Edge~~ — `CORS_ALLOWED_ORIGIN` już w `generate-recipe` / `create-checkout` (ustaw secret w Supabase).

---

## 1. Mapa powierzchni aplikacji (nawigacja + viewport)

### 1.1 Klucze widoku głównego (`view`)

Źródło: [`src/components/AppViewport.jsx`](src/components/AppViewport.jsx), [`src/navigation/navModel.js`](src/navigation/navModel.js).

| Klucz    | Etykieta (nav)           | Zawartość                                            | Wymaga sesji                |
| -------- | ------------------------ | ---------------------------------------------------- | --------------------------- |
| `dis`    | Discover / Odkryj        | `MainRecipePanel` — widok publiczny (`isPublicView`) | Nie                         |
| `rank`   | Rankings / Rankingi      | `RankingsView`                                       | Nie                         |
| `my`     | My / Moje                | `MainRecipePanel` — przepisy prywatne                | Tak (tab ukryty dla gościa) |
| `soc`    | Community / Społeczność  | `CommunityView`                                      | Tak                         |
| `prof`   | Profile / Profil         | `ProfileView` (wbudowany w `KuchniAI.jsx`)           | Tak                         |
| `_login` | Login (tylko mobile nav) | Wywołuje `openAuth('login')`, nie zmienia `view`     | Nie                         |

Gość widzi w nawigacji: `dis`, `rank`, `_login`. Użytkownik zalogowany: `dis`, `rank`, `my`, `soc`, `prof`.

### 1.2 Stan dodatkowy w panelu przepisów

- `discoverTab` (np. recipes vs battles — przekazywany do `MainRecipePanel`) steruje podzakładkami odkrywania bez osobnego klucza `view`.

### 1.3 Globalne modale i overlaye (`ModalHost`)

Źródło: [`src/components/ModalHost.jsx`](src/components/ModalHost.jsx).

| Stan                              | Komponent                                    | Uwagi                                   |
| --------------------------------- | -------------------------------------------- | --------------------------------------- |
| `showAdd`                         | `AddChoiceMdl`                               | Wymaga `sess`                           |
| `showAI`                          | `GenMdl`                                     | AI + upgrade                            |
| `showMan`                         | `ManMdl`                                     |                                         |
| `showAuth`                        | `AuthMdl`                                    | Tryb string (`login`/`register`/…)      |
| `cookRecipe`                      | `CookingMode`                                | Pełnoekranowy                           |
| `showShop`                        | `ShoppingListMdl`                            |                                         |
| `showSub`                         | `SubMdl`                                     | Stripe / subskrypcja                    |
| `showNotif`                       | `NotifMdl`                                   |                                         |
| `showHist`                        | `HistMdl`                                    | Historia AI                             |
| `showUpgrade`                     | `UpgradeMdl`                                 | Powód (np. favs)                        |
| `showNut`                         | `NutritionGoalsMdl`                          | Wymaga `sess` w `ModalHost`             |
| `showCols`                        | `CollectionsMdl`                             |                                         |
| `showPlan`                        | `MealPlannerMdl`                             |                                         |
| `showDiet`                        | `DietPrefsMdl`                               |                                         |
| `showGam`                         | `GamMdl`                                     |                                         |
| `viewingUser` / `viewingUserFull` | `UserProfilePreview` / `UserProfileFullView` |                                         |
| `showPerkShop`                    | `PerkShopMdl`                                |                                         |
| `showUnifiedShop`                 | `UnifiedShopMdl`                             |                                         |
| `showChatFloat`                   | `ChatFloatMdl`                               | Przycisk 💬 gdy float zamknięty         |
| `showOnboard`                     | `OnboardingMdl`                              | Warunek `getOnboarded()`                |
| `showReport`                      | `ReportMdl`                                  | Obiekt `{ type, targetId, targetName }` |

### 1.4 Modale profilu (poza `ModalHost`)

Źródło: komponent `ProfileView` w [`KuchniAI.jsx`](KuchniAI.jsx) (ok. linii 3880+): kolekcje, planer, dieta, cele, osiągnięcia, historia AI, edycja wyglądu profilu (`showColorMdl`) — **podwójna powierzchnia** względem części modalnej w `ModalHost` (np. `NutritionGoalsMdl`, `CollectionsMdl` renderowane w obu miejscach w zależności od ścieżki).

### 1.5 Powiązanie funkcji produktowych

```mermaid
flowchart TB
  subgraph nav [Primary_nav]
    dis[dis Discover]
    rank[rank Rankings]
    my[my MyRecipes]
    soc[soc Community]
    prof[prof Profile]
  end
  subgraph modals [ModalHost_and_globals]
    AI[GenMdl AI]
    Auth[AuthMdl]
    Chat[ChatFloatMdl]
    Shop[UnifiedShopMdl SubMdl]
  end
  dis --> AI
  prof --> Shop
  soc --> Chat
  dis --> Auth
```

---

## 2. Macierz: rola × funkcja × warunki + testy

Legenda testów: **V** = Vitest (unit/regresja), **P** = Playwright, **M** = tylko manual.

### 2.1 Role

- **Gość:** brak `sess`
- **User:** zwykły zalogowany
- **Mod / Admin:** flagi w `sess` (wg kodu podglądu profilu)

### 2.2 Macierz skrócona

| Funkcja                  | Gość               | User                  | Mod/Admin         | Offline / błąd API                                  | Testy automatyczne                                                                                              |
| ------------------------ | ------------------ | --------------------- | ----------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Publiczny feed przepisów | Tak                | Tak                   | Tak               | `BootErrorBanner` + pusty feed po błędzie bootstrap | **M** (bootstrap w `useAppBootstrap`)                                                                           |
| Rankingi                 | Tak                | Tak                   | Tak               | Jak wyżej                                           | **M**                                                                                                           |
| Moje przepisy            | Nie                | Tak                   | Tak               | Wymaga sesji                                        | **M**                                                                                                           |
| Społeczność              | Nie                | Tak                   | Tak               | Częściowo degrade                                   | **M**                                                                                                           |
| Profil + personalizacja  | Nie                | Tak                   | Tak + panel admin | Lokalny stan + sync                                 | **M**                                                                                                           |
| AI generate              | Nie                | Tak (limity tier)     | Tak               | Edge timeout / limity                               | **V** [`src/lib/api.ai-regression.test.js`](src/lib/api.ai-regression.test.js) — warstwa klienta, nie pełny E2E |
| Ulubione                 | Nie                | Tak (limit → Upgrade) | Tak               | **M**                                               |                                                                                                                 |
| Czat DM / global / grupy | Zależnie od modułu | Tak                   | Tak               | **M**                                               |                                                                                                                 |
| Stripe checkout          | Nie                | Tak                   | Tak               | Redirect URL                                        | **M**                                                                                                           |
| Newsletter bar           | Nie                | Tak (tier z ads)      | Tak               | **M**                                               |                                                                                                                 |
| Lista zakupów / planer   | Gość: local        | Tak + sync            | Tak               | Migracja w bootstrap                                | **V** [`storage.regression.test.js`](src/storage.regression.test.js)                                            |

### 2.3 Istniejące testy i luki

| Plik                                                                                   | Co faktycznie weryfikuje                                 |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [`tests/e2e/app-smoke.spec.js`](tests/e2e/app-smoke.spec.js)                           | Shell marki, landmark desktop nav, parametry `?upgrade=` |
| [`src/i18n.integrity.test.js`](src/i18n.integrity.test.js)                             | Spójność kluczy i18n                                     |
| [`src/storage.regression.test.js`](src/storage.regression.test.js)                     | Magazyn lokalny                                          |
| [`src/utils/coreHelpers.regression.test.js`](src/utils/coreHelpers.regression.test.js) | Helpers                                                  |
| [`src/hooks/useResponsiveLayout.test.js`](src/hooks/useResponsiveLayout.test.js)       | Breakpoint                                               |
| [`src/hooks/useNotificationsState.test.js`](src/hooks/useNotificationsState.test.js)   | Powiadomienia                                            |
| [`src/hooks/useSelectionState.test.js`](src/hooks/useSelectionState.test.js)           | Wybór przepisu                                           |

**Luki krytyczne:** brak E2E dla logowania OTP, checkout success/cancel query params, `ModalHost` (AI/auth), Regresji wizualnych społeczności.

`npm run typecheck` — **przechodzi** (stan na dzień audytu).

---

## 3. Bezpieczeństwo, RLS i Edge Functions

### 3.1 Polityki RLS (rdzeń)

[`001_initial.sql`](supabase/migrations/001_initial.sql): Włączone RLS m.in. na `profiles`, `recipes`, interakcjach (likes/ratings/comments), `favorites`, `ai_usage`, `ai_history`, funkcjach rodzinnych, `invite_codes`. Rozszerzenia w [`016_extensions.sql`](supabase/migrations/016_extensions.sql) (`global_chat`, `battle_submissions`). Kolejne migracje (`010`–`019`) dotyczą DM, grup, twardnień — audyt wdrożeniowy powinien zweryfikować **supabase db diff** na środowisku docelowym.

**Uwaga krytyczna:** `create policy "profiles_read_all" on profiles for select using (true);` — każdy klient z anon/authenticated może czytać **wszystkie** wiersze `profiles`. Jeśli w tabeli są pola wrażliwe (email w profilu, notatki moderacji itd.), jest to ryzyko prywatności. Rekomendacja: widok publiczny minimalny lub polityka SELECT ograniczona.

### 3.2 Edge: `generate-recipe`

- Wymaga nagłówka `Authorization`; weryfikuje użytkownika przez `supabase.auth.getUser` ([`generate-recipe/index.ts`](supabase/functions/generate-recipe/index.ts)).
- **CORS:** nagłówki z `corsHeadersFor(req)` i sekretu `CORS_ALLOWED_ORIGIN` (lista po `,` lub `*`) — ustaw w Supabase Edge secrets dla produkcji.

### 3.3 Edge: `create-checkout`

- Wymaga `Authorization`; waliduje `tier` i `interval` whitelistą; używa Service Role do profilu ([`create-checkout/index.ts`](supabase/functions/create-checkout/index.ts)).

### 3.4 Edge: `stripe-webhook`

- Weryfikacja sygnatury Stripe ([`stripe-webhook/index.ts`](supabase/functions/stripe-webhook/index.ts)).
- Idempotencja: tabela [`020_stripe_webhook_idempotency.sql`](supabase/migrations/020_stripe_webhook_idempotency.sql) (`stripe_webhook_events`); przy błędzie handlera wpis jest usuwany, aby Stripe mógł ponowić. Rozszerzenie [`029_stripe_webhook_event_type.sql`](supabase/migrations/029_stripe_webhook_event_type.sql): kolumna `event_type` (Stripe `event.type`) przy insertcie deduplikacji.
- **Uwaga:** `PRICE_TO_TIER` mapuje także `STRIPE_PRICE_FAMILY_*` jeśli ustawione w env (w kodzie widoczna gałąź `family` w TIERS w generate-recipe); spójność z `ALLOWED_TIERS` w checkout (`basic`/`premium`/`pro` only) — tier „family” może być tylko legacy / inną ścieżką.

### 3.5 Klient: sekrety

[`main.jsx`](main.jsx): `window.__KUCHNIAI_CONFIG__` — nadal można nadpisać z zewnątrz; **nie** umieszczać tam kluczy produkcyjnych (AI po stronie Edge).

---

## 4. UX, wizualne i a11y — checklist wyników audytu kodu

| Kryterium                       | Stan                     | Dowód / komentarz                                                                                                                                                                                        |
| ------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Responsywność                   | Dobry fundament          | [`useResponsiveLayout.js`](src/hooks/useResponsiveLayout.js), `safe-area` w [`MobileBottomNav.jsx`](src/components/MobileBottomNav.jsx), inset dla FAB w [`ModalHost.jsx`](src/components/ModalHost.jsx) |
| Blokada interakcji pod modalami | Tak                      | `shellBlocked` + `inert` na głównym shellu w [`KuchniAI.jsx`](KuchniAI.jsx)                                                                                                                              |
| Escape z overlayów              | Bogaty                   | [`useEscapeCloseStack.js`](src/hooks/useEscapeCloseStack.js) — kolejność priorytetów zdefiniowana                                                                                                        |
| Focus trap w modalach           | Częściowo                | Nie każdy modal używa tego samego wzorca co `handleDialogTabKeyDown` wewnątrz `KuchniAI.jsx`; `ModalHost` nie importuje wspólnego trap                                                                   |
| `aria-current` na zakładkach    | Ujednocone               | [`MobileBottomNav.jsx`](src/components/MobileBottomNav.jsx) i [`DesktopTopNav.jsx`](src/components/DesktopTopNav.jsx) ustawiają `aria-current` / `aria-label` na `<nav>`                                 |
| Live region dla błędów boot     | Tak                      | [`BootErrorBanner.jsx`](src/components/BootErrorBanner.jsx) — `role="alert"`, `aria-live="assertive"`                                                                                                    |
| Kontrast / motywy               | Wymaga próbek manualnych | Palety w [`src/app/themeConfig.js`](src/app/themeConfig.js) — automatyczny audyt kontrastu nie był uruchamiany w tej iteracji                                                                            |
| i18n banner błędu               | Prop `lang`              | [`BootErrorBanner.jsx`](src/components/BootErrorBanner.jsx) respektuje `lang` aplikacji                                                                                                                  |

---

## 5. Wydajność i runtime

- **Pierwszy render:** brak code-splitting widoku głównego — cały [`KuchniAI.jsx`](KuchniAI.jsx) ładowany naraz.
- **Listy:** [`RecipeCards.jsx`](src/components/RecipeCards.jsx) — przy bardzo dużych listach rozważyć wirtualizację (nie mierzono FPS).
- **Efekty sieciowe:** Bootstrap sekwencyjny: public → sesja → równoległe `Promise.all` dla danych użytkownika ([`useAppBootstrap.js`](src/hooks/useAppBootstrap.js)).
- **SW:** [`public/sw.js`](public/sw.js) — cache-first dla samego origin; ryzyko **stale** `main.jsx` po deploy (standardowy temat PWA); `skipWaiting` + `clients.claim` przyspiesza takeover.

---

## 6. Dług techniczny i rzeczy „bez sensu”

| Issue                                                         | Severity | Dowód                                                                                                            | Rekomendacja                                                          |
| ------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Monolit ~4858 LOC                                             | P2       | [`KuchniAI.jsx`](KuchniAI.jsx)                                                                                   | Wyekstrahować `ProfileView`, battle/community shells, stałe `T[lang]` |
| Podwójne renderowanie niektórych modali (profil vs ModalHost) | P3       | Ten sam typ modala w dwóch miejscach                                                                             | Jedna fabryka modaleni                                                |
| `window.__KUCHNIAI_CONFIG__`                                  | P3       | [`main.jsx`](main.jsx)                                                                                           | Nie nadpisywać sekretami w HTML/snippetach                            |
| Telemetry domyślnie w DEV                                     | P4       | [`devTelemetry.js`](src/lib/devTelemetry.js) — włączone gdy `VITE_DEBUG_TELEMETRY` nie wyłącza                   | Upewnić się, że prod nie ma `VITE_DEBUG_TELEMETRY_URL`                |
| Edge CORS                                                     | P3       | [`generate-recipe`](supabase/functions/generate-recipe), [`create-checkout`](supabase/functions/create-checkout) | Ustawić secret `CORS_ALLOWED_ORIGIN` (lista po przecinku lub `*`)     |

---

## 7. Backlog zgłoszeń (P0–P3)

| ID   | Priorytet | Typ        | Opis                                                                                                                                                              |
| ---- | --------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-01 | —         | —          | _(usunięte: eksperymentalny Profil V2)_                                                                                                                           |
| B-02 | P1        | Prywatność | **W toku w repo:** `027_profiles_privacy_phase1` + `028_fix_profiles_rls_…` — trzeba `db push` / SQL na produkcję.                                                |
| B-03 | P2        | Test       | **Częściowo:** smoke gość desktop/mobile w `app-smoke.spec.js`. Bootstrap error path nadal **M**.                                                                 |
| B-04 | P2        | Płatności  | **W toku w repo:** `stripe_webhook_events` + migracja `029` (kolumna `event_type`); insert w `stripe-webhook` uzupełniony. Wdróż migrację przed deployem funkcji. |
| B-05 | —         | —          | _(zrobione: desktop nav `aria-current` / `aria-label`)_                                                                                                           |
| B-06 | —         | —          | _(zrobione: `BootErrorBanner` + `lang`)_                                                                                                                          |
| B-07 | —         | —          | _(zrobione: jeden plik `useHomeFilters.ts`)_                                                                                                                      |

---

## 8. Mapa monolitu `KuchniAI.jsx` (wysoki poziom)

_Aktualizacja 2026-05-02: `HomeFeed` → [`HomeFeed.jsx`](../src/components/HomeFeed.jsx); `getRecipeTitleForLang` → [`getRecipeTitleForLang.js`](../src/lib/getRecipeTitleForLang.js); ramka modali `Mdl` → [`Mdl.jsx`](../src/components/Mdl.jsx); szkielet boot → [`BootSkeletonGrid.jsx`](../src/components/BootSkeletonGrid.jsx). Osobno istnieje uproszczony `Mdl` w [`ui.jsx`](../src/components/ui.jsx) (CostMdl) — ewentualna późniejsza unifikacja z `ModalFrame.jsx`._

```
~L1–400    importy, stałe MC/PERKS, helpery UI, dialog Tab trap
~400–3100  komponenty pomocnicze, karty, battle UI, Auth/Gen modale, ProfileView…
~3666+     BootSkeletonGrid, App(): stan globalny, bootstrap, hooks, AppViewport, ModalHost
```

---

## 9. Następne kroki operacyjne (poza kodem)

- Uruchomić `npm run build` i przejrzeć rozmiary chunków oraz Lighthouse na staging.
- Na projekcie Supabase: potwierdzić aplikację **wszystkich** migracji 001–019 i test RLS z rolą `anon` / `authenticated`.
- Potwierdzić zmienne Stripe (`STRIPE_PRICE_*`) zgodne z produktami i metadanymi webhooka.

---

_Koniec raportu audytu wykonanego wg planu „Pełny audyt KuchniAI”._
