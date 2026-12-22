import { expect, test, type Page } from '@playwright/test';

import { agentPath, composer, onlyOn, openAgent, PHONE } from './support';

onlyOn([PHONE, 'mbp-1512', 'fhd-1920']);

const RETURNING_USER = '00000000-0000-4000-8000-0000000000a1';
const SEEN_KEY = `olvar.onboarding.seen.${RETURNING_USER}`;
const SKELETON_MIN_MS = 300;
const FRAME_INTERVAL_MS = 1000 / 60;
const SPAN_TOLERANCE_MS = Math.ceil(FRAME_INTERVAL_MS);
const AT_END_PX = 24;

type Frame = { t: number; skeleton: boolean; content: number | null };

async function returningUser(page: Page) {
  await page.addInitScript((key) => window.localStorage.setItem(key, '1'), SEEN_KEY);
}

async function sampleFrames(page: Page, contentId = 'conversation-content') {
  await page.addInitScript((id) => {
    const frames: { t: number; skeleton: boolean; content: number | null }[] = [];
    (window as unknown as { __frames: typeof frames }).__frames = frames;
    const skeletonShown = () => document.querySelector('[aria-label="Loading the conversation"]') != null;
    const record = () => {
      const content = document.querySelector(`[data-testid="${id}"]`);
      frames.push({
        t: performance.now(),
        skeleton: skeletonShown(),
        content: content ? Number(getComputedStyle(content).opacity) : null,
      });
    };
    const sample = () => {
      record();
      if (frames.length < 2000) requestAnimationFrame(sample);
    };
    new MutationObserver(() => {
      if (skeletonShown() !== (frames.at(-1)?.skeleton ?? false)) record();
    }).observe(document, { childList: true, subtree: true });
    requestAnimationFrame(sample);
  }, contentId);
}

async function frames(page: Page): Promise<Frame[]> {
  await page.waitForTimeout(800);
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames);
}

function skeletonSpan(all: Frame[]) {
  const start = all.findIndex((f) => f.skeleton);
  if (start < 0) return 0;
  const end = all.findIndex((f, i) => i > start && !f.skeleton);
  return (all[end] ?? all.at(-1)!).t - all[start].t;
}

function firstContent(all: Frame[]) {
  return all.find((f) => f.content != null)?.content ?? null;
}

async function distanceToEnd(page: Page) {
  return page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight - window.scrollY);
}

async function settledDistance(page: Page) {
  let previous = Number.NaN;
  for (let i = 0; i < 30; i++) {
    const current = await distanceToEnd(page);
    if (current === previous) return current;
    previous = current;
    await page.waitForTimeout(250);
  }
  return previous;
}

test.describe('while the history loads', () => {
  test.beforeEach(async ({ page }) => returningUser(page));

  test('Send stays disabled, visibly and for assistive technology, and the draft sends once ready', async ({ page }) => {
    await page.goto(agentPath('default', { historyDelay: '1600' }));
    await expect(page.getByLabel('Loading the conversation')).toBeVisible();
    await expect(page.getByTestId('conversation-starters')).toHaveCount(0);
    await composer(page).fill('Hello');
    const sendButton = page.getByRole('button', { name: 'Send' });
    await expect(sendButton).toHaveAttribute('aria-disabled', 'true');
    const dimmed = await sendButton.evaluate((el) => Number(getComputedStyle(el.parentElement!).opacity));
    expect(dimmed).toBeLessThan(0.6);
    await sendButton.click({ force: true });
    await composer(page).press('Enter');
    await expect(page.getByLabel('You said: Hello')).toHaveCount(0);
    await expect(composer(page)).toHaveValue('Hello');
    await expect(page.getByTestId('conversation-messages')).toBeVisible();
    await expect(sendButton).not.toHaveAttribute('aria-disabled', 'true');
    await expect(composer(page)).toHaveValue('Hello');
    await sendButton.click();
    await expect(page.getByLabel('You said: Hello')).toBeVisible();
  });

  test('the skeleton stays at least 300 ms for history delayed 550 ms and crossfades to the content', async ({ page }) => {
    await sampleFrames(page);
    await page.goto(agentPath('default', { historyDelay: '550' }));
    await expect(page.getByTestId('conversation-messages')).toBeVisible();
    const all = await frames(page);
    expect(skeletonSpan(all)).toBeGreaterThanOrEqual(SKELETON_MIN_MS - SPAN_TOLERANCE_MS);
    expect(firstContent(all)).toBeLessThan(0.9);
    expect(all.at(-1)!.content).toBe(1);
  });

  test('reduced motion keeps the minimum time and shows the content without a fade', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sampleFrames(page);
    await page.goto(agentPath('default', { historyDelay: '550' }));
    await expect(page.getByTestId('conversation-messages')).toBeVisible();
    const all = await frames(page);
    expect(skeletonSpan(all)).toBeGreaterThanOrEqual(SKELETON_MIN_MS - SPAN_TOLERANCE_MS);
    expect(firstContent(all)).toBe(1);
  });

  test('instant history shows no skeleton and no fade', async ({ page }) => {
    await sampleFrames(page);
    await page.goto(agentPath('default'));
    await expect(page.getByTestId('conversation-messages')).toBeVisible();
    const all = await frames(page);
    expect(all.some((f) => f.skeleton)).toBe(false);
    expect(firstContent(all)).toBe(1);
  });
});

test.describe('opening a message the tab already has', () => {
  test.beforeEach(async ({ page }) => returningUser(page));

  test('an acknowledged push for a cached card refreshes first and never offers the stale action', async ({ page }) => {
    await page.goto('/?withhold=5&historyDelay=1500');
    const card = page.getByTestId('care-card-4');
    await expect(card.getByRole('button', { name: 'I watered you' })).toBeVisible({ timeout: 10_000 });
    await openFromWorker(page, 4);
    await expect(card.getByRole('button', { name: 'I watered you' })).toHaveAttribute('aria-disabled', 'true');
    await card.getByRole('button', { name: 'I watered you' }).click({ force: true });
    await expect(card.getByRole('button', { name: 'I watered you' })).toHaveCount(0, { timeout: 10_000 });
    await expect(card.getByLabel(/^Logged: Watered/)).toBeVisible();
    await expect(page.getByLabel(/^Logged: Watered/)).toHaveCount(1);
  });
});

test.describe('opening a message the tab has not loaded', () => {
  test('a link to a message that does not exist ends at the latest message', async ({ page }) => {
    for (const scenario of ['default', 'unread'] as const) {
      await openAgent(page, scenario, { message: '99999' });
      expect(await settledDistance(page)).toBeLessThanOrEqual(AT_END_PX);
    }
  });

  test('an acknowledged push for a newer message, missed by Realtime, shows that message', async ({ page }) => {
    await openAgent(page, 'default', { withhold: '1' });
    const newest = await page.evaluate(() =>
      Math.max(...Array.from(document.querySelectorAll('[id^="conversation-message-"]')).map((el) => Number(el.id.split('-').at(-1)))),
    );
    const missed = newest + 1;
    await expect(page.locator(`#conversation-message-${missed}`)).toHaveCount(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'auto' }));
    await openFromWorker(page, missed);
    const target = page.locator(`#conversation-message-${missed}`);
    await expect(target).toBeAttached();
    await expect(target).toBeInViewport();
  });
});

async function openFromWorker(page: Page, id: number) {
  const ack = await page.evaluate(
    (messageId) =>
      new Promise<unknown>((resolve) => {
        const channel = new MessageChannel();
        channel.port1.onmessage = (event) => resolve(event.data);
        navigator.serviceWorker.dispatchEvent(
          new MessageEvent('message', { data: { type: 'olvar:open-message', message_id: messageId }, ports: [channel.port2] }),
        );
        setTimeout(() => resolve(null), 3000);
      }),
    id,
  );
  expect(ack).toEqual({ type: 'olvar:open-message-ack' });
}

async function seenFlag(page: Page) {
  return page.evaluate((key) => window.localStorage.getItem(key), SEEN_KEY);
}

test.describe('first visit', () => {
  test('an acknowledged push opens the withheld message from Meet without completing onboarding', async ({ page }) => {
    await page.goto('/?scenario=thirsty&withhold=3');
    await expect(page.getByTestId('onboarding-screen')).toBeVisible();
    await openFromWorker(page, 3);
    await expect(page.locator('#conversation-message-3')).toBeInViewport();
    await expect(page.getByTestId('onboarding-screen')).toHaveCount(0);
    expect(await seenFlag(page)).toBeNull();
  });

  test('a message link opens withheld history and leaves Meet for the next ordinary visit', async ({ page }) => {
    await page.goto('/?withhold=9&message=9');
    await expect(page.locator('#conversation-message-9')).toBeInViewport();
    await expect(page.getByTestId('onboarding-screen')).toHaveCount(0);
    expect(await seenFlag(page)).toBeNull();
    await page.goto('/?scenario=empty');
    await expect(page.getByTestId('onboarding-screen')).toBeVisible();
    await page.getByTestId('onboarding-skip').click();
    await expect(page.getByTestId('conversation-starters')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('conversation-starters')).toBeVisible();
  });

  test('a link to withheld history keeps the skeleton, a disabled Send and the draft, with no starters, until the target loads', async ({ page }) => {
    await page.addInitScript(() => {
      const seen = { starters: false, empty: false };
      (window as unknown as { __seen: typeof seen }).__seen = seen;
      const sample = () => {
        if (document.querySelector('[data-testid="conversation-starters"]')) seen.starters = true;
        if (document.querySelector('[data-testid="conversation-empty"]')) seen.empty = true;
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await page.goto('/?withhold=9&message=1&historyDelay=3000');
    await page.waitForTimeout(3600);
    await expect(page.getByLabel('Loading the conversation')).toBeVisible();
    await composer(page).fill('Hello');
    await composer(page).press('Enter');
    await expect(page.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#conversation-message-1')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel('You said: Hello')).toHaveCount(0);
    await expect(composer(page)).toHaveValue('Hello');
    expect(await page.evaluate(() => (window as unknown as { __seen: unknown }).__seen)).toEqual({ starters: false, empty: false });
  });

  test('an acknowledged push from Meet never shows the starters while the withheld page loads', async ({ page }) => {
    await page.goto('/?scenario=thirsty&withhold=3&historyDelay=550');
    await expect(page.getByTestId('onboarding-screen')).toBeVisible();
    await page.evaluate(() => {
      const seen = { starters: false };
      (window as unknown as { __seen: typeof seen }).__seen = seen;
      const sample = () => {
        if (document.querySelector('[data-testid="conversation-starters"]')) seen.starters = true;
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    await openFromWorker(page, 3);
    await expect(page.locator('#conversation-message-3')).toBeInViewport();
    expect(await page.evaluate(() => (window as unknown as { __seen: unknown }).__seen)).toEqual({ starters: false });
  });

  for (const scenario of ['default', 'empty'] as const) {
    test(`delayed history crossfades from the skeleton into ${scenario === 'empty' ? 'Meet' : 'messages'}`, async ({ page }) => {
      await sampleFrames(page, 'agent-home-content');
      await page.goto(agentPath(scenario, { historyDelay: '550' }));
      await expect(page.getByTestId(scenario === 'empty' ? 'onboarding-screen' : 'conversation-messages')).toBeVisible();
      const all = await frames(page);
      expect(skeletonSpan(all)).toBeGreaterThanOrEqual(SKELETON_MIN_MS - SPAN_TOLERANCE_MS);
      expect(firstContent(all)).toBeLessThan(0.9);
      expect(all.at(-1)!.content).toBe(1);
      expect(await seenFlag(page)).toBe(scenario === 'empty' ? null : '1');
    });
  }

  test('reduced motion preserves the minimum without fading', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await sampleFrames(page, 'agent-home-content');
    await page.goto('/?historyDelay=550');
    await expect(page.getByTestId('conversation-messages')).toBeVisible();
    const all = await frames(page);
    expect(skeletonSpan(all)).toBeGreaterThanOrEqual(SKELETON_MIN_MS - SPAN_TOLERANCE_MS);
    expect(firstContent(all)).toBe(1);
  });

  test('instant history skips the skeleton and records the decision for later opens', async ({ page }) => {
    await sampleFrames(page, 'agent-home-content');
    await openAgent(page);
    expect(await seenFlag(page)).toBe('1');
    const all = await frames(page);
    expect(all.some((f) => f.skeleton)).toBe(false);
    expect(firstContent(all)).toBe(1);
    await page.goto('/?historyDelay=1600');
    await expect(page.getByLabel('Loading the conversation')).toBeVisible();
    await expect(composer(page)).toBeVisible();
  });
});
