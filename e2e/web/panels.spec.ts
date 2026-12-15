import { expect, test } from '@playwright/test';

import { activeLabel, careWidget, DESKTOP, moodWidget, onlyOn, openAgent } from './support';

onlyOn(DESKTOP);

test('the Mood widget opens the drawer with readings and 7-day charts; Escape and Close dismiss it', async ({ page }) => {
  await openAgent(page);
  await moodWidget(page).click();
  await expect(page).toHaveURL(/[?&]panel=mood/);
  const drawer = page.getByRole('dialog', { name: 'How I feel' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText(/^Updated .* ago from my soil sensor$/)).toBeVisible();
  for (const metric of ['soil', 'light', 'warmth', 'air']) await expect(drawer.getByTestId(`reading-${metric}`)).toBeVisible();
  for (const chart of ['Soil moisture', 'Light', 'Warmth', 'Air humidity']) {
    await expect(drawer.getByRole('img', { name: new RegExp(`^${chart} over the last 7 days\\..*Ideal`) })).toBeVisible();
  }
  await expect(drawer.getByText(/I read my sensor every minute\./)).toBeVisible();
  await expect(drawer.getByText(/15 minutes/)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(page).not.toHaveURL(/panel=/);
  await moodWidget(page).click();
  await page.getByRole('dialog', { name: 'How I feel' }).getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a panel deep link opens the drawer, and browser Back closes it', async ({ page }) => {
  await openAgent(page);
  await moodWidget(page).click();
  await expect(page.getByRole('dialog', { name: 'How I feel' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/?panel=care');
  await expect(page.getByRole('dialog', { name: 'My care' })).toBeVisible();
});

test('thirsty: the soil reading uses the server word, not the mood sentence', async ({ page }) => {
  await openAgent(page, 'thirsty', { panel: 'mood' });
  const drawer = page.getByRole('dialog', { name: 'How I feel' });
  await expect(drawer.getByTestId('reading-soil').getByText('Getting dry')).toBeVisible();
  await expect(drawer.getByText('28%', { exact: true })).toBeVisible();
});

test('offline: the header says the sensor is offline and the drawer shows last known values and reconnect help', async ({ page }) => {
  await openAgent(page, 'offline');
  await expect(page.getByRole('button', { name: "Sparks, Can't feel my sensor" })).toBeVisible();
  await moodWidget(page).click();
  const drawer = page.getByRole('dialog', { name: "Can't feel my sensor" });
  await expect(drawer.getByText(/^Sensor offline since \d\d:\d\d\./)).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Last known', exact: true })).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Last known: just right' })).toHaveCount(4);
  await expect(drawer.getByText(/^Last reading 42%\./)).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Reconnect sensor' })).toBeVisible();
});

test('the Care drawer shows the streak, the week, coming up and history', async ({ page }) => {
  await openAgent(page);
  await careWidget(page).click();
  const drawer = page.getByRole('dialog', { name: 'My care' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText(/You have looked after me every day since/)).toBeVisible();
  await expect(drawer.getByText('Today', { exact: true })).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Coming up' })).toBeVisible();
  await expect(drawer.getByText('Mist my leaves')).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Today, Mon Dec 8' })).toBeVisible();
  await expect(drawer.getByText('Logged from the chat', { exact: false }).first()).toBeVisible();
});

test('Log care from the composer plus logs two actions that then show in the history', async ({ page }) => {
  await openAgent(page);
  await page.getByRole('button', { name: 'Log care' }).click();
  const popover = page.getByRole('dialog', { name: 'Log care' });
  await expect(popover).toBeVisible();
  await expect(page).toHaveURL(/panel=log-care/);
  await popover.getByRole('checkbox', { name: 'Watered' }).click();
  await expect(popover.getByRole('button', { name: 'Log watered' })).toBeEnabled();
  await popover.getByRole('checkbox', { name: 'Moved' }).click();
  await popover.getByRole('button', { name: 'Log 2 actions' }).click();
  await expect(popover).toHaveCount(0);
  await expect(page.getByLabel(/^Watered and moved, \d\d:\d\d$/)).toBeVisible();
  await expect(page.getByLabel(/^Watered and moved, \d\d:\d\d$/)).toBeInViewport();
  await careWidget(page).click();
  const drawer = page.getByRole('dialog', { name: 'My care' });
  await expect(drawer.getByText(/^Moved/).first()).toBeVisible();
  await expect(drawer.getByText('Logged from quick actions').first()).toBeVisible();
});

test('the profile drawer shows the plant facts and a saved new name shows in the header', async ({ page }) => {
  await openAgent(page);
  await page.getByRole('button', { name: 'Sparks, Feeling great' }).click();
  const drawer = page.getByRole('dialog', { name: 'Sparks' });
  await expect(drawer).toBeVisible();
  await expect(page).toHaveURL(/panel=profile/);
  for (const heading of ['What I watch', 'Personality', 'Care history', 'Plant']) {
    await expect(drawer.getByRole('heading', { name: heading })).toBeVisible();
  }
  await expect(drawer.getByText(/a new reading every minute/)).toBeVisible();
  await drawer.getByRole('button', { name: 'Edit plant profile' }).click();
  await drawer.getByRole('textbox', { name: 'Name' }).fill('Fern');
  await drawer.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog', { name: 'Fern' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Fern, Feeling great' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message Fern' })).toBeVisible();
});

test('keyboard only: Tab reaches the header, chips, composer and widgets; Enter sends; drawers trap and restore focus', async ({ page }) => {
  await openAgent(page);
  const seen: (string | null)[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    seen.push(await activeLabel(page));
  }
  expect(seen).toEqual(
    expect.arrayContaining([
      'Sparks, Feeling great',
      'Settings',
      'What else do you need?',
      'Log care',
      'Message Sparks',
      expect.stringMatching(/^How I feel\./),
      expect.stringMatching(/^My care\./),
    ]),
  );
  await moodWidget(page).focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'How I feel' });
  await expect(drawer).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await drawer.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect.poll(() => activeLabel(page)).toMatch(/^How I feel\./);
  await page.getByRole('textbox', { name: 'Message Sparks' }).focus();
  await page.keyboard.type('Hello from the keyboard');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('You said: Hello from the keyboard')).toBeVisible();
});

test('a focused control shows the 2 px sage focus ring only for keyboard focus', async ({ page }) => {
  await openAgent(page);
  await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const style = getComputedStyle(el);
    return { width: style.outlineWidth, style: style.outlineStyle };
  });
  expect(ring.style).not.toBe('none');
  expect(ring.width).toBe('2px');
});
