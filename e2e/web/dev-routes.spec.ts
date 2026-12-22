import { expect, test } from '@playwright/test';

import { onlyOn } from './support';

onlyOn(['mbp-1512']);

for (const [path, testID] of [
  ['/gallery', 'gallery'],
  ['/agent-gallery', 'agent-gallery-scroll'],
  ['/scenarios', 'scenarios'],
]) {
  test(`the production export shows the not-found screen at ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText('This page doesn’t exist.')).toBeVisible();
    await expect(page.getByTestId(testID)).toHaveCount(0);
  });
}

test('the production export shows the not-found screen at /_sitemap and lists no dev pages', async ({ page }) => {
  await page.goto('/_sitemap');
  await expect(page.getByText('This page doesn’t exist.')).toBeVisible();
  await expect(page.getByTestId('expo-router-sitemap')).toHaveCount(0);
  await expect(page.getByText(/gallery|scenarios/)).toHaveCount(0);
});
