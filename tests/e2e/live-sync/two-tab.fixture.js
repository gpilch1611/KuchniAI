import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  twoTabs: async ({ browser }, use) => {
    const context = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('kai_onboard', '1');
      } catch {}
    });
    const pageA = await context.newPage();
    const pageB = await context.newPage();

    await Promise.all([pageA.goto('/'), pageB.goto('/')]);
    await use({ context, pageA, pageB });
    await context.close();
  },
});

export { expect };
