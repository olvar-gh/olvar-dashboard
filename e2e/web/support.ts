import { expect, test, type Page, type TestInfo } from '@playwright/test';

export const DESKTOP = ['fhd-1920', 'mbp-1512'] as const;
export const PHONE = 'web-narrow';

export type Scenario =
  | 'default'
  | 'thirsty'
  | 'needs_light'
  | 'too_cold'
  | 'too_warm'
  | 'resting'
  | 'uneasy'
  | 'offline'
  | 'empty'
  | 'not_paired'
  | 'unread';

export function onlyOn(projects: readonly string[]) {
  test.beforeEach(({}, info: TestInfo) => {
    test.skip(!projects.includes(info.project.name), `runs on ${projects.join(', ')}`);
  });
}

export function agentPath(scenario: Scenario = 'default', extra: Record<string, string> = {}, path = '/') {
  const params = new URLSearchParams({ ...(scenario === 'default' ? {} : { scenario }), ...extra });
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export async function openAgent(page: Page, scenario: Scenario = 'default', extra: Record<string, string> = {}) {
  await page.goto(agentPath(scenario, extra));
  await expect(page.getByTestId('agent-home')).toBeVisible();
  if (scenario !== 'empty' && scenario !== 'not_paired') await expect(page.getByTestId('conversation-messages')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export function composer(page: Page) {
  return page.getByRole('textbox', { name: /^Message / });
}

export function header(page: Page) {
  return page.getByTestId('chat-header');
}

export function moodWidget(page: Page) {
  return page.getByRole('button', { name: /^How I feel\./ });
}

export function careWidget(page: Page) {
  return page.getByRole('button', { name: /^My care\./ });
}

export async function activeLabel(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    return el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? el.id ?? el.tagName;
  });
}

export async function send(page: Page, text: string) {
  await composer(page).fill(text);
  await composer(page).press('Enter');
}
