import { expect, test, type Page } from '@playwright/test';

import { header, onlyOn, openAgent, type Scenario } from './support';

onlyOn(['mbp-1512']);

const moods: { scenario: Scenario; headline: string; detail: string; dot: string }[] = [
  { scenario: 'default', headline: 'Feeling great', detail: 'Moist soil, bright light, cozy air', dot: 'rgb(78, 154, 68)' },
  { scenario: 'thirsty', headline: 'A little thirsty', detail: 'Soil is drying out, light and air are fine', dot: 'rgb(74, 144, 200)' },
  { scenario: 'needs_light', headline: 'Needs more light', detail: 'It has been dim here during the day', dot: 'rgb(226, 168, 43)' },
  { scenario: 'too_cold', headline: 'A bit too cold', detail: 'I could use a warmer spot, away from drafts', dot: 'rgb(95, 163, 168)' },
  { scenario: 'too_warm', headline: 'A bit too warm', detail: 'I could use a cooler spot, away from the heat', dot: 'rgb(224, 122, 79)' },
  { scenario: 'resting', headline: 'Resting', detail: 'Quiet hours, everything is fine', dot: 'rgb(59, 70, 48)' },
  { scenario: 'uneasy', headline: 'Not quite right', detail: 'Air a bit dry', dot: 'rgb(217, 154, 43)' },
  { scenario: 'offline', headline: "Can't feel my sensor", detail: 'No readings since 17:55', dot: 'rgb(154, 159, 146)' },
];

async function dotColor(page: Page) {
  const dot = header(page).getByTestId('plant-avatar-dot');
  await page.waitForTimeout(400);
  return dot.evaluate((node) => getComputedStyle(node).backgroundColor);
}

async function avatarMark(page: Page) {
  return header(page).locator('svg path').first().getAttribute('d');
}

let defaultMark: string | null = null;

for (const mood of moods) {
  test(`${mood.scenario}: dot colour, headline and detail with the same avatar`, async ({ page }) => {
    await openAgent(page, mood.scenario);
    await expect(page.getByRole('button', { name: `Sparks, ${mood.headline}` })).toBeVisible();
    await expect(page.getByRole('button', { name: `How I feel. ${mood.headline}. ${mood.detail}` })).toBeVisible();
    await expect.poll(() => dotColor(page)).toBe(mood.dot);
    const mark = await avatarMark(page);
    expect(mark).toBeTruthy();
    defaultMark ??= mark;
    expect(mark).toBe(defaultMark);
  });
}
