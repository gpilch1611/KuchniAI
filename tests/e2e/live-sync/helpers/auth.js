import { expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loginButton,
  loginSubmitButton,
  logoutButton,
  myTabButton,
  passwordInput,
  usernameInput,
} from './selectors.js';
import { waitForAppReady } from './waits.js';

/** Desktop-only: header shows logout (see HeaderBar.jsx). */
const DESKTOP_VIEWPORT_MIN_WIDTH = 900;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../../../');
const ENV_CANDIDATES = ['.env.e2e', '.env.local'];

function parseEnvLine(line) {
  const trimmed = String(line || '').trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const idx = trimmed.indexOf('=');
  if (idx <= 0) return null;
  const key = trimmed.slice(0, idx).trim();
  if (!key) return null;
  let val = trimmed.slice(idx + 1).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  return [key, val];
}

function readEnvFileValues() {
  const out = {};
  for (const name of ENV_CANDIDATES) {
    const file = path.join(REPO_ROOT, name);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const kv = parseEnvLine(line);
      if (!kv) continue;
      const [k, v] = kv;
      if (!(k in out)) out[k] = v;
    }
  }
  return out;
}

function readCreds() {
  const fileEnv = readEnvFileValues();
  const username =
    process.env.E2E_USERNAME ||
    process.env.E2E_USER ||
    fileEnv.E2E_USERNAME ||
    fileEnv.E2E_USER ||
    '';
  const password = process.env.E2E_PASSWORD || fileEnv.E2E_PASSWORD || '';
  return { username, password };
}

/** For negative E2E: valid username + intentionally wrong password (env / .env files). */
export function getNegativeLoginCreds() {
  const { username } = readCreds();
  const fileEnv = readEnvFileValues();
  const wrongPassword =
    process.env.E2E_WRONG_PASSWORD || fileEnv.E2E_WRONG_PASSWORD || '';
  if (!username || !wrongPassword) return null;
  return { username, wrongPassword };
}

export function isE2EConfigured() {
  const { username, password } = readCreds();
  return Boolean(username && password);
}

/** Safe for logs — never includes password. */
export function getE2EUsernameForLogging() {
  const { username } = readCreds();
  if (!username) return '(not set)';
  if (username.includes('@')) {
    const [u, d] = username.split('@');
    return `${u.length ? `${u[0]}***` : '***'}@${d}`;
  }
  return username.length > 2 ? `${username.slice(0, 2)}***` : '***';
}

export async function hasSessionToken(page) {
  return page.evaluate(() => {
    try {
      const keys = Object.keys(localStorage || {});
      return keys.some((k) => k.includes('auth-token') && localStorage.getItem(k));
    } catch {
      return false;
    }
  });
}

export async function dismissBlockingOverlays(page) {
  const nextLikeButton = page.getByRole('button', {
    name: /Dalej|Next|Continue|Got it|Start|Rozpocznij/i,
  }).first();
  const closeLikeButton = page.getByRole('button', {
    name: /Zamknij|Close|Skip|Pomiń|Pomijam|Close tour|Zakończ|Wróć|Back|Nie teraz|Not now/i,
  }).first();

  for (let i = 0; i < 14; i += 1) {
    const nextVisible = await nextLikeButton.isVisible().catch(() => false);
    if (nextVisible) {
      await nextLikeButton.click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(120);
      continue;
    }

    const closeVisible = await closeLikeButton.isVisible().catch(() => false);
    if (closeVisible) {
      await closeLikeButton.click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(120);
      continue;
    }

    await page.waitForTimeout(120);
  }
}

async function fillFirstVisible(candidates, value) {
  for (const locator of candidates) {
    const count = await locator.count();
    if (!count) continue;
    const first = locator.first();
    if (!(await first.isVisible())) continue;
    await first.fill(value);
    return true;
  }
  return false;
}

export async function fillAndSubmitLogin(page, username, password) {
  await loginButton(page).click();
  const usernameFilled = await fillFirstVisible(
    [
      usernameInput(page),
      page.getByLabel(/Email|Nazwa użytkownika|Username/i),
      page.getByRole('textbox', { name: /Email|Nazwa użytkownika|Username/i }),
      page.locator('input[type="email"], input[name="email"], input[id*="email" i]'),
    ],
    username,
  );
  if (!usernameFilled) throw new Error('Could not find login username/email input in auth modal.');

  const passwordFilled = await fillFirstVisible(
    [
      passwordInput(page),
      page.getByLabel(/Hasło|Password/i),
      page.locator('input[type="password"], input[name="password"], input[id*="password" i]'),
    ],
    password,
  );
  if (!passwordFilled) throw new Error('Could not find login password input in auth modal.');

  await loginSubmitButton(page).click();
}

export const LOGIN_ERROR_TEXT_RX =
  /Błędny email lub hasło\.|Wrong email or password\./i;

async function waitForLoginOutcome(page, timeoutMs = 20_000) {
  const errLine = page.getByText(LOGIN_ERROR_TEXT_RX);
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await hasSessionToken(page)) return;
    if (await errLine.isVisible().catch(() => false)) {
      throw new Error(
        'Login failed: invalid email or password. Check E2E_USERNAME / E2E_PASSWORD and Supabase auth.',
      );
    }
    await page.waitForTimeout(200);
  }
  if (await hasSessionToken(page)) return;
  throw new Error(
    'Login timed out: no session token in localStorage. Check VITE_SUPABASE_* , network, and E2E credentials.',
  );
}

/**
 * Asserts session token and signed-in nav (Moje on all viewports; Wyloguj in header on desktop).
 */
export async function assertSignedIn(page, expectImpl = expect) {
  await expectImpl
    .poll(async () => hasSessionToken(page), {
      message: 'Expected auth session token in localStorage',
      timeout: 5_000,
    })
    .toBe(true);
  await expectImpl(myTabButton(page)).toBeVisible({ timeout: 15_000 });
  const vp = page.viewportSize();
  const desktop = Boolean(vp && vp.width >= DESKTOP_VIEWPORT_MIN_WIDTH);
  if (desktop) {
    await expectImpl(logoutButton(page)).toBeVisible({ timeout: 12_000 });
  }
}

export async function ensureLoggedIn(page, options = {}) {
  const { verifyUi = true } = options;
  await waitForAppReady(page);
  await dismissBlockingOverlays(page);
  if (await hasSessionToken(page)) {
    if (verifyUi) await assertSignedIn(page);
    return;
  }

  const { username, password } = readCreds();
  if (!username || !password) {
    throw new Error(
      'Missing E2E credentials. Set E2E_USERNAME/E2E_PASSWORD in shell, .env.local, or .env.e2e.',
    );
  }

  await fillAndSubmitLogin(page, username, password);
  await waitForLoginOutcome(page, 20_000);
  await dismissBlockingOverlays(page);
  if (verifyUi) await assertSignedIn(page);
}

export async function ensureLoggedInBoth(pageA, pageB, options = {}) {
  const { verifyUi = true } = options;
  await ensureLoggedIn(pageA, { verifyUi });
  await dismissBlockingOverlays(pageA);
  await pageB.reload();
  await waitForAppReady(pageB);
  await dismissBlockingOverlays(pageB);
  await expect
    .poll(async () => hasSessionToken(pageB), {
      message: 'Waiting for second tab to reflect signed-in state',
      timeout: 20_000,
    })
    .toBe(true);
  await dismissBlockingOverlays(pageB);
  if (verifyUi) await assertSignedIn(pageB);
}
