import { expect, test, type Page } from '@playwright/test';

import { DESKTOP, onlyOn, openAgent } from './support';

onlyOn(DESKTOP);

test('the gear opens the two-pane settings with Back to the plant', async ({ page }) => {
  await openAgent(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation');
  for (const item of ['Plant profile', 'Care targets', 'Check-ins', 'Devices & calibration', 'Notifications', 'Account']) {
    await expect(nav.getByRole('link', { name: item })).toBeVisible();
  }
  await expect(page.getByText(/Sensors and Timeline/)).toHaveCount(0);
  await page.getByRole('link', { name: 'Back to Sparks' }).click();
  await expect(page.getByTestId('agent-home')).toBeVisible();
});

test('check-in mode and quiet hours persist after a reload', async ({ page }) => {
  await page.goto('/settings/check-ins');
  await expect(page.getByRole('heading', { name: 'How often Sparks checks in' })).toBeVisible();
  await page.getByRole('button', { name: /^Morning, midday and evening/ }).click();
  await expect(page.getByRole('button', { name: 'Morning, midday and evening, Selected' })).toBeVisible();
  const from = page.getByRole('textbox', { name: 'From' });
  await from.fill('23:30');
  await from.press('Enter');
  await expect(page.getByText(/Overnight, 7 hours 30 min until 07:00/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Morning, midday and evening, Selected' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'From' })).toHaveValue('23:30');
  await expect(page.getByRole('textbox', { name: 'Until' })).toHaveValue('07:00');
});

test('quiet hours refuse the same time for From and Until', async ({ page }) => {
  await page.goto('/settings/check-ins');
  const until = page.getByRole('textbox', { name: 'Until' });
  await until.fill('22:00');
  await until.press('Enter');
  await expect(page.getByText(/From and Until need to be different times/)).toBeVisible();
});

function browserPermission(page: Page, permission: NotificationPermission) {
  return page.addInitScript((value) => {
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => value });
  }, permission);
}

test('notifications show the browser permission state, the per-type switches and Email summary as not available', async ({ page }) => {
  await browserPermission(page, 'default');
  await page.goto('/settings/notifications');
  await expect(page.getByRole('heading', { name: 'Notifications in this browser' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allow notifications' })).toBeVisible();
  await expect(page.getByText(/Push is not set up for this site yet/)).toBeVisible();
  for (const name of ['When I need care', 'Morning check-in', 'Weekly insight']) {
    await expect(page.getByRole('switch', { name })).toBeChecked();
  }
  await page.getByRole('switch', { name: 'Weekly insight' }).click();
  await expect(page.getByRole('switch', { name: 'Weekly insight' })).not.toBeChecked();
  await expect(page.getByText('Email summary')).toBeVisible();
  await expect(page.getByText('Not available yet')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Email summary' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Weekly insight' })).not.toBeChecked();
});

test('notifications report a blocked browser permission with Try again', async ({ page }) => {
  await browserPermission(page, 'denied');
  await page.goto('/settings/notifications');
  await expect(page.getByText('Notifications are blocked in this browser. Allow them in the site settings, then try again.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Allow notifications' })).toHaveCount(0);
});

test('the soil calibration wizard still opens from Devices', async ({ page }) => {
  await page.goto('/settings/devices');
  await page.getByRole('button', { name: 'Recalibrate' }).click();
  await expect(page.getByTestId('calibration')).toBeVisible();
  await expect(page.getByText('Live reading')).toBeVisible();
});
