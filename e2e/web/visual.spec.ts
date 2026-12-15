import { expect, test, type Page } from '@playwright/test';

import { DESKTOP, onlyOn, openAgent, type Scenario } from './support';

onlyOn(DESKTOP);

const MON_DEC_8_1820_SEOUL = new Date('2025-12-08T09:20:00Z');

type Screen = { name: string; open: (page: Page) => Promise<void> };

const conversation = (scenario: Scenario) => async (page: Page) => {
  await openAgent(page, scenario);
  await expect(page.getByRole('button', { name: /^How I feel\./ })).toBeVisible();
};

const panel = (name: string, title: string | RegExp, scenario: Scenario = 'default') => async (page: Page) => {
  await openAgent(page, scenario, { panel: name });
  await expect(page.getByRole('dialog', { name: title })).toBeVisible();
  await page.waitForTimeout(600);
};

const screens: Screen[] = [
  { name: 'A01-Conversation', open: conversation('default') },
  { name: 'A03-Mood', open: panel('mood', 'How I feel') },
  { name: 'A04-Care', open: panel('care', 'My care') },
  { name: 'A05-LogCare', open: panel('log-care', 'Log care') },
  { name: 'A06-Thirsty', open: conversation('thirsty') },
  { name: 'A06-Offline', open: conversation('offline') },
  { name: 'A07-Profile', open: panel('profile', 'Sparks') },
  {
    name: 'A09-Onboarding',
    open: async (page) => {
      await page.goto('/?scenario=empty');
      await expect(page.getByRole('button', { name: 'Say hello to Sparks' })).toBeVisible();
    },
  },
  {
    name: 'A09-NoSensor',
    open: async (page) => {
      await page.goto('/?scenario=not_paired');
      await expect(page.getByRole('heading', { name: "I can't feel anything yet" })).toBeVisible();
    },
  },
  {
    name: 'A10-Settings',
    open: async (page) => {
      await page.goto('/settings/check-ins');
      await expect(page.getByRole('heading', { name: 'How often Sparks checks in' })).toBeVisible();
    },
  },
  {
    name: 'SignIn',
    open: async (page) => {
      await page.goto('/sign-in?session=signed-out');
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    },
  },
];

for (const screen of screens) {
  test(`${screen.name} matches its baseline`, async ({ page }) => {
    await page.clock.setFixedTime(MON_DEC_8_1820_SEOUL);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await screen.open(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await expect(page).toHaveScreenshot(`${screen.name}.png`, {
      scale: 'css',
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.001,
    });
  });
}
