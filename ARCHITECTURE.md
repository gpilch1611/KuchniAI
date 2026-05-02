# ARCHITECTURE

## Goal

KuchniAI is a React + Vite app with Supabase as backend. The frontend composes UI/state, while API access is centralized in `src/lib/api.js` and grouped via `src/services/*`.

## Layers

### 1) App Composition

- Main entry: `KuchniAI.jsx`.
- Responsibilities:
  - global view and modal orchestration,
  - wiring domain hooks,
  - rendering major screens and modals.
- Orchestration shell is now split into focused UI components:
  - `HeaderBar`: top header controls (branding, theme/lang toggles, auth/session actions).
  - `BootErrorBanner`: inline startup error banner rendered under the header.
  - `DesktopTopNav`: desktop-only section navigation tabs.
  - `MobileBottomNav`: mobile-only fixed bottom navigation.
  - `MainRecipePanel`: main recipe/discover/my-content panel (filters, lists, selected recipe detail, battles tab).
  - `NewsletterBar`: session-aware newsletter strip (shown for signed-in users with ads tier).
  - `ModalHost`: centralized rendering of modal/overlay stack based on grouped modal state.
- Parent-to-child wiring follows grouped-props pattern (instead of long flat prop lists), e.g. `ui`, `session`, `state`, `data`, `actions`, `helpers`, `setters`, `callbacks`, `components`, `filters`, `selection`, `modals`, `dnd`, `ctx`.

### 2) Domain Hooks (`src/hooks`)

- `useAppBootstrap`: app startup, public recipes, current session, user data hydration.
- `useAppSessionActions`: login/logout and subscription upgrade handling.
- `useRecipeActions`: private recipe CRUD and publish/unpublish flows.
- `usePublicRecipeInteractions`: likes/ratings/comments for public recipes.
- `useHomeFilters` (`useHomeFilters.ts`): discover/favorites/my list filtering, sorting, search suggestions.
- `useNotificationsState`: notif timestamps/count and clear action.
- `useRecipeDnDOrder`: private list drag-and-drop order with localStorage persistence.
- `useDirectMessagesMigration`: one-time legacy DM migration.
- `useEscapeCloseStack`: Escape-key modal stack behavior.
- `useResponsiveLayout`: responsive breakpoint state.
- `useSelectionState`: selected recipe id/type helpers.
- `useModalStateStage1|2|3`: staged modal state organization.

### 3) Service Grouping (`src/services`)

- `profile.js`: auth/session/profile/admin-related exports.
- `recipes.js`: recipe/AI/battle-related exports.
- `social.js`: favorites/chat/community/reporting-related exports.

### 4) Data Access (`src/lib`)

- `supabase.js`: Supabase client with graceful fallback when env config is missing.
- `api.js`: canonical async data layer used by hooks/services.

## Key Flows

### Boot

1. `useAppBootstrap` archives nutrition day and fetches public recipes.
2. Loads current user session.
3. If logged in, hydrates private recipes/favorites/history/notifications.
4. Marks app as ready.

### Recipe

- Private recipe operations via `useRecipeActions`.
- Public interactions via `usePublicRecipeInteractions`.
- List browsing via `useHomeFilters`.

### Social

- Global chat, DMs, community groups via `social` service + API.
- Legacy DM migration handled in `useDirectMessagesMigration`.

## Reliability and Safety

- Most async boot/migration effects use unmount guards.
- Supabase config fallback keeps UI from crashing when env is missing.
- AI client-side secret fallback removed; AI path is server-side via Edge functions.
- Boot failures are surfaced non-fatally through `BootErrorBanner` while app shell stays mounted.

## Observability

- Live sync and realtime hooks emit structured `[obs]` events through `src/lib/observability.js`.
- Edge function runtime emits structured `[obs]` events through `supabase/functions/_shared/observability.ts`.
- Logs are privacy-safe by default: sensitive keys are redacted and arrays are summarized by size.
- Browser verbosity env vars:
  - `VITE_OBS_LOG_LEVEL` = `debug|info|warn|error|off` (default: `debug` in dev, `error` in prod).
  - `VITE_OBS_VERBOSE` = `true|false` (default: `true` in dev, `false` in prod; when false, only `error` level is emitted).
- Edge verbosity env vars:
  - `OBS_LOG_LEVEL` = `debug|info|warn|error|off` (default: `debug` in local edge runtime, `error` otherwise).
  - `OBS_VERBOSE` = `true|false` (default: `true` in local edge runtime, `false` otherwise).
- Inspect browser logs in DevTools Console by filtering for `[obs]`; inspect edge logs with `supabase functions logs --name generate-recipe` and filter `[obs]`.
- Profile access is privacy-hardened in phases: direct `profiles` reads are scoped to self/admin, while cross-user lookups use narrow RPC projections.

## Testing Strategy

- `npm run build` for production sanity.
- `npm run smoke` for build + preview + basic HTML checks.
- Manual smoke checklist should cover auth, CRUD, public interactions, notifications, DM/chat, and modal stack behavior.
