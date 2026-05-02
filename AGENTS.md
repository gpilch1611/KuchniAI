# Agents

## Cursor Cloud specific instructions

### Overview
KuchniAI is a React + Vite single-page app (Polish AI recipe platform) with a Supabase BaaS backend. The main entry point is `KuchniAI.jsx` (root-level, ~5k lines).

### Running the app
- `npm run dev` starts Vite on `http://localhost:8080`
- The app shell loads without Supabase credentials (graceful fallback in `src/lib/supabase.js`); a red banner indicates missing config
- Full backend features (auth, recipes, chat) require `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`

### Testing
- **Unit tests:** `npm test` (vitest, excludes `tests/e2e/`). There is 1 pre-existing test failure in `coreHelpers.regression.test.js` (`normalizeOpenDMUser` returns an extra `starterText` field).
- **E2E tests:** `npm run test:e2e` (Playwright, starts its own Vite server on port 4173). Requires Chromium: `npx playwright install --with-deps chromium`.
- **Smoke test:** `npm run smoke` — builds, starts preview server, and checks HTML structure.
- **Build:** `npm run build` (Vite production build).

### Pre-existing issues
- One unit test failure: `normalizeOpenDMUser("Bob")` test expects `{ id, username }` but function also returns `starterText: ""`.

### Environment
- Node.js 20.x, npm.
- No Docker, no monorepo — single `package.json` at root.
- `.env` is created from `.env.example`; without Supabase credentials the UI shell still loads for frontend-only development.
