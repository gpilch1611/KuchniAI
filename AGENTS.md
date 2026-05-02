# Agents

## Cursor Cloud specific instructions

### Overview

KuchniAI is a React 18 + Vite 6 SPA (Polish AI recipe platform) with Supabase BaaS backend. Main entry: `main.jsx` → `KuchniAI.jsx` (~3564 lines, monolith). Views extracted to `src/views/`, components in `src/components/`.

### Quick commands

All commands documented in `docs/POLECENIA_NAJWAZNIEJSZE.md` and `package.json` scripts.

| Task       | Command                                           |
| ---------- | ------------------------------------------------- |
| Dev server | `npm run dev` (port 8080)                         |
| Build      | `npm run build`                                   |
| Lint       | `npm run lint`                                    |
| Format     | `npm run format` (write) / `npm run format:check` |
| Typecheck  | `npm run typecheck`                               |
| Unit tests | `npm test -- --run`                               |
| E2E tests  | `npm run test:e2e`                                |
| Smoke test | `npm run smoke`                                   |

### Gotchas

- The app shell loads **without Supabase credentials** (graceful fallback in `src/lib/supabase.js`). A red banner will show — this is normal for frontend-only dev.
- E2E tests in `tests/e2e/live-sync/` require `E2E_USERNAME` and `E2E_PASSWORD` env vars pointing to a real Supabase account. Without them, those 4 tests fail; the 5 other E2E tests pass.
- ESLint config relaxes rules for `KuchniAI.jsx` (monolith) — `no-unused-vars`, `no-undef`, `exhaustive-deps` are off for that file.
- `src/components/FABBtn.jsx` was dead code (removed). The active FABBtn lives inline in `KuchniAI.jsx`.
- CI uses Node 22. Locally Node 20+ works fine.
- `npm run format:check` must pass before pushing — CI runs lint which assumes Prettier formatting.
