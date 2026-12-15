import { expect, test, type Page } from '@playwright/test';

import { onlyOn, openAgent, PHONE } from './support';

onlyOn([PHONE, 'layout-1000', 'mbp-1512', 'fhd-1920']);

const LOADS = 10;
const SETTLE_SAMPLE_MS = 250;
const AFTER_SETTLE_MS = 1200;

async function settledScroll(page: Page) {
  let previous = -1;
  for (let i = 0; i < 40; i++) {
    const current = await page.evaluate(() => window.scrollY);
    if (current === previous) return current;
    previous = current;
    await page.waitForTimeout(SETTLE_SAMPLE_MS);
  }
  throw new Error('the scroll position never settled');
}

async function targetPlacement(page: Page) {
  return page.evaluate(() => {
    const target = document.getElementById('conversation-message-1');
    const covering = Array.from(
      document.querySelectorAll('[data-testid="agent-home-header"], [data-testid="widget-pills"]'),
    ).filter((el) => ['sticky', 'fixed'].includes(getComputedStyle(el).position));
    return {
      top: target ? target.getBoundingClientRect().top : Number.NaN,
      cover: Math.max(0, ...covering.map((el) => el.getBoundingClientRect().bottom)),
      viewport: window.innerHeight,
      scrollY: window.scrollY,
    };
  });
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`a notification link keeps its message below the sticky header and widgets after the scroll settles (${reducedMotion})`, async ({ page }) => {
    test.setTimeout(LOADS * 15_000);
    await page.emulateMedia({ reducedMotion });
    const misplaced: string[] = [];
    for (let load = 1; load <= LOADS; load++) {
      await openAgent(page, 'unread', { message: '1' });
      await expect(page.locator('#conversation-message-1')).toBeAttached();
      await settledScroll(page);
      await page.waitForTimeout(AFTER_SETTLE_MS);
      await settledScroll(page);
      const placed = await targetPlacement(page);
      if (!(placed.top >= placed.cover && placed.top < placed.viewport)) misplaced.push(`load ${load}: ${JSON.stringify(placed)}`);
    }
    expect(misplaced).toEqual([]);
  });
}
