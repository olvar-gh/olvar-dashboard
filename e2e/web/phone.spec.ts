import { expect, test } from '@playwright/test';

import { composer, moodWidget, onlyOn, openAgent, PHONE, send } from './support';

onlyOn([PHONE]);

test('at 402 wide the conversation follows the iPhone frame: header, pinned pill row, composer, no sideways scroll', async ({ page }) => {
  await openAgent(page);
  await expect(page.getByRole('button', { name: 'Sparks, Feeling great' })).toBeVisible();
  const pills = page.getByTestId('widget-pills');
  await expect(pills).toBeInViewport();
  await expect(moodWidget(page)).toBeVisible();
  await expect(composer(page)).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(402);
  await page.mouse.wheel(0, -2000);
  await page.mouse.wheel(0, 2000);
  await expect(pills).toBeInViewport();
  await expect(page.getByTestId('widget-rail')).toHaveCount(0);
});

test('at 402 wide the Mood panel is a bottom sheet over the full width', async ({ page }) => {
  await openAgent(page);
  await moodWidget(page).click();
  const sheet = page.getByRole('dialog', { name: 'How I feel' });
  await expect(sheet).toBeVisible();
  const box = await sheet.boundingBox();
  expect(box?.x).toBe(0);
  expect(box?.width).toBe(402);
  expect(box!.y).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
});

test('at 402 wide sending a message still works', async ({ page }) => {
  await openAgent(page);
  await send(page, 'Small screen hello');
  await expect(page.getByLabel('You said: Small screen hello')).toBeInViewport();
  await expect(page.getByText(/Thanks for asking!/)).toBeVisible();
});
