import { expect, test, type Page } from '@playwright/test';

import { DESKTOP, moodWidget, onlyOn, openAgent, send } from './support';

onlyOn(DESKTOP);

async function dialogLeft(page: Page) {
  return page.getByRole('dialog').evaluate((node) => node.getBoundingClientRect().left);
}

async function glassSurfaces(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('body *'))
      .map((el) => {
        const style = getComputedStyle(el);
        const backdrop = style.getPropertyValue('backdrop-filter') || style.getPropertyValue('-webkit-backdrop-filter');
        return { tag: el.tagName, id: el.getAttribute('data-testid'), backdrop, filter: style.filter };
      })
      .filter(({ backdrop, filter }) => (backdrop && backdrop !== 'none') || /blur\(/.test(filter)),
  );
}

test('no web surface uses glass or blur, also mid-transition and with every panel open', async ({ page }) => {
  await openAgent(page, 'unread');
  expect(await glassSurfaces(page)).toEqual([]);
  for (const panel of ['mood', 'care', 'profile', 'log-care', 'insight']) {
    await page.goto(`/?panel=${panel}`);
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await glassSurfaces(page)).toEqual([]);
  }
  await page.goto('/');
  await moodWidget(page).click();
  expect(await glassSurfaces(page)).toEqual([]);
});

test('the drawer grows in over time with full motion', async ({ page }) => {
  await openAgent(page);
  await moodWidget(page).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const clip = await page.getByRole('dialog').evaluate((node) => node.getAnimations().length);
  expect(clip).toBeGreaterThan(0);
});

test('swapping drawer content crossfades the outgoing and incoming panels', async ({ page }) => {
  await openAgent(page, 'not_paired');
  await moodWidget(page).click();
  await expect(page.getByTestId('panel-content-mood')).toBeVisible();
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const frames: { mood: number | null; pairing: number | null }[] = [];
    (window as unknown as { __swap: typeof frames }).__swap = frames;
    const opacity = (id: string) => {
      const node = document.querySelector(`[data-testid="${id}"]`);
      return node ? Number(getComputedStyle(node).opacity) : null;
    };
    const sample = () => {
      frames.push({ mood: opacity('panel-content-mood'), pairing: opacity('panel-content-pairing') });
      if (frames.length < 120) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.getByTestId('mood-panel').getByRole('button', { name: 'Pair sensor' }).click();
  await expect(page.getByTestId('panel-content-mood')).toHaveCount(0);
  const frames = await page.evaluate(() => (window as unknown as { __swap: { mood: number | null; pairing: number | null }[] }).__swap);
  const both = frames.filter((f) => f.mood != null && f.pairing != null);
  expect(both.some((f) => f.mood! > 0 && f.mood! < 1)).toBe(true);
  expect(both.some((f) => f.pairing! > 0 && f.pairing! < 1)).toBe(true);
  expect(await page.getByTestId('panel-content-pairing').evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
  await expect(page.getByRole('dialog')).toHaveCount(1);
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`Shift+Tab right after a keyboard swap stays inside the incoming panel (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openAgent(page, 'not_paired');
    await moodWidget(page).focus();
    await page.keyboard.press('Enter');
    const pair = page.getByTestId('mood-panel').getByRole('button', { name: 'Pair sensor' });
    await expect(pair).toBeVisible();
    await page.waitForTimeout(600);
    await pair.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('panel-content-pairing')).toBeVisible();
    await page.waitForTimeout(35);
    await page.keyboard.press('Shift+Tab');
    const where = () =>
      page.evaluate(() => {
        const active = document.activeElement;
        return {
          inPairing: !!active?.closest('[data-testid="panel-content-pairing"]'),
          inHidden: !!active?.closest('[aria-hidden="true"], [inert]'),
          body: active === document.body,
        };
      });
    expect(await where()).toEqual({ inPairing: true, inHidden: false, body: false });
    await page.waitForTimeout(400);
    expect(await where()).toEqual({ inPairing: true, inHidden: false, body: false });
  });
}

test.describe('with prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('drawers appear in place without movement and the flows still work', async ({ page }) => {
    await openAgent(page, 'thirsty');
    await moodWidget(page).click();
    const drawer = page.getByRole('dialog', { name: 'How I feel' });
    await expect(drawer).toBeVisible();
    const first = await dialogLeft(page);
    expect(await drawer.evaluate((node) => node.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.getKeyframes().some((k: Keyframe) => 'clipPath' in k)).length)).toBe(0);
    await page.waitForTimeout(400);
    expect(await dialogLeft(page)).toBe(first);
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await page.getByRole('button', { name: 'I watered you' }).click();
    await expect(page.getByLabel(/^Logged: Watered, \d\d:\d\d$/)).toBeVisible();
    await send(page, 'How are you?');
    await expect(page.getByText(/Thanks for asking!/)).toBeVisible();
  });

  test('the typing indicator dots stay still', async ({ page }) => {
    await openAgent(page);
    await send(page, 'Are you there?');
    const typing = page.getByTestId('conversation-typing');
    await expect(typing).toBeVisible();
    const styles = () => typing.evaluate((node) => Array.from(node.querySelectorAll('*')).map((el) => el.getAttribute('style')).join('|'));
    const before = await styles();
    await page.waitForTimeout(300);
    expect(await styles()).toBe(before);
  });
});
