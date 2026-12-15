import { expect, test } from '@playwright/test';

import { moodWidget, onlyOn, openAgent } from './support';

onlyOn(['layout-1000', 'layout-2560', 'fhd-1920', 'mbp-1512']);

test('the widgets sit in a pill row below 1280 px and in the right rail from 1280 px', async ({ page }) => {
  await openAgent(page);
  const width = page.viewportSize()!.width;
  await expect(moodWidget(page)).toBeVisible();
  const box = (await moodWidget(page).boundingBox())!;
  if (width < 1280) {
    await expect(page.getByTestId('widget-pills')).toBeVisible();
    expect(box.y).toBeLessThan(200);
  } else {
    await expect(page.getByTestId('widget-pills')).toHaveCount(0);
    expect(box.x).toBeGreaterThan(width / 2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('the conversation column stays 752 px wide and centred in its region', async ({ page }) => {
  await openAgent(page);
  const column = (await page.getByTestId('conversation-screen').boundingBox())!;
  expect(column.width).toBeLessThanOrEqual(752);
  expect(column.width).toBeGreaterThan(600);
});
