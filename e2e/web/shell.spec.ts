import { expect, test } from '@playwright/test';

import { FIXTURE_EMAIL, FIXTURE_PASSWORD } from '../../src/data/fixtures/generate';
import { onlyOn } from './support';

onlyOn(['mbp-1512']);

test('signed out, a deep link goes to sign in and back after signing in', async ({ page }) => {
  await page.goto('/settings/check-ins?session=signed-out');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fsettings%2Fcheck-ins$/);
  await page.getByLabel('Email').fill(FIXTURE_EMAIL);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await page.getByLabel('Password').fill(FIXTURE_PASSWORD);
  await page.getByLabel('Password').press('Enter');
  await expect(page).toHaveURL(/\/settings\/check-ins$/);
  await expect(page.getByRole('heading', { name: 'How often Sparks checks in' })).toBeVisible();
});

test('signed out, a web push link keeps its message through sign in', async ({ page }) => {
  await page.goto('/?session=signed-out&message=130');
  await expect(page).toHaveURL(/\/sign-in\?next=%2F%3Fmessage%3D130$/);
  await page.getByLabel('Email').fill(FIXTURE_EMAIL);
  await page.getByLabel('Password').fill(FIXTURE_PASSWORD);
  await page.getByLabel('Password').press('Enter');
  await expect(page.getByTestId('agent-home')).toBeVisible();
  await expect(page).toHaveURL(/^http:\/\/localhost:\d+\/$/);
});

for (const next of ['/\\evil.example', '/\\/evil.example', '/..//evil.example', '/\t/evil.example']) {
  test(`a return path ${JSON.stringify(next)} that leaves the origin goes to the conversation`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/sign-in?session=signed-out&next=${encodeURIComponent(next)}`);
    await page.getByLabel('Email').fill(FIXTURE_EMAIL);
    await page.getByLabel('Password').fill(FIXTURE_PASSWORD);
    await page.getByLabel('Password').press('Enter');
    await expect(page).toHaveURL(/^http:\/\/localhost:\d+\/$/);
    await expect(page.getByTestId('agent-home')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('signed in, sign-in redirects to the conversation', async ({ page }) => {
  await page.goto('/sign-in');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('agent-home')).toBeVisible();
});

for (const path of ['/?panel=mood', '/?panel=care', '/settings', '/settings/notifications']) {
  test(`deep link ${path} survives a reload`, async ({ page }) => {
    await page.goto(path);
    const ready = () => (path.includes('panel=') ? page.getByRole('dialog') : page.getByRole('heading', { name: 'Settings', level: 1 }));
    await expect(ready()).toBeVisible();
    await page.reload();
    await expect(ready()).toBeVisible();
  });
}

for (const path of ['/sensors', '/timeline', '/chat', '/no/such/page']) {
  test(`the removed or unknown route ${path} does not crash`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.locator('#root')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });
}

test('the service worker is served from the site root', async ({ request }) => {
  const response = await request.get('/sw.js');
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('notificationclick');
});
