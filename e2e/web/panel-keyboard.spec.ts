import { expect, test, type Locator, type Page } from '@playwright/test';

import { panelNames, type PanelName } from '../../src/features/shell/panels';

import { composer, onlyOn, openAgent, PHONE, type Scenario } from './support';

type Opener = {
  scenario: Scenario;
  control: (page: Page) => Locator;
  title: string | RegExp;
};

const openers: Readonly<Record<PanelName, Opener>> = {
  mood: {
    scenario: 'default',
    control: (page) => page.getByRole('button', { name: /^How I feel\./ }),
    title: 'How I feel',
  },
  care: {
    scenario: 'default',
    control: (page) => page.getByRole('button', { name: /^My care\./ }),
    title: 'My care',
  },
  'log-care': {
    scenario: 'default',
    control: (page) => page.getByTestId('composer-plus'),
    title: 'Log care',
  },
  insight: {
    scenario: 'default',
    control: (page) => page.getByRole('button', { name: /^Insight\./ }),
    title: /./,
  },
  profile: {
    scenario: 'default',
    control: (page) => page.getByRole('button', { name: /^Sparks, / }),
    title: 'Sparks',
  },
  pairing: {
    scenario: 'not_paired',
    control: (page) => page.getByRole('button', { name: 'How pairing works' }),
    title: 'How pairing works',
  },
};

const SETTLE_MS = 700;
const MAX_TAB_STOPS = 80;

type Stop = {
  key: string;
  label: string | null;
  region: boolean;
  inDialog: boolean;
};

async function openByKeyboard(page: Page, name: PanelName): Promise<{ dialog: Locator }> {
  await expect(page.getByTestId('panel-overlay')).toHaveCount(0);
  const opener = openers[name].control(page);
  await opener.focus();
  await page.evaluate(() => {
    document.querySelectorAll('[data-kbd-opener]').forEach((el) => el.removeAttribute('data-kbd-opener'));
    (document.activeElement as HTMLElement).setAttribute('data-kbd-opener', '');
  });
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: openers[name].title });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(SETTLE_MS);
  return { dialog };
}

async function closedAndRestored(page: Page) {
  await expect(page.getByTestId('panel-overlay')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement?.hasAttribute('data-kbd-opener') ?? false)).toBe(true);
}

async function currentStop(page: Page): Promise<Stop> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector('[role="dialog"]');
    if (!el || el === document.body) return { key: 'BODY', label: null, region: false, inDialog: false };
    if (!el.dataset.kbdStop) el.dataset.kbdStop = String(document.querySelectorAll('[data-kbd-stop]').length);
    return {
      key: el.dataset.kbdStop,
      label: el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? el.textContent?.slice(0, 40) ?? el.tagName,
      region: el.getAttribute('role') === 'region',
      inDialog: !!dialog && dialog.contains(el),
    };
  });
}

async function tabCycle(page: Page, backwards: boolean): Promise<Stop[]> {
  const stops: Stop[] = [];
  for (let i = 0; i < MAX_TAB_STOPS; i++) {
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
    const stop = await currentStop(page);
    if (stops.length > 0 && stop.key === stops[0].key) return stops;
    stops.push(stop);
  }
  throw new Error(`Tab did not wrap within ${MAX_TAB_STOPS} stops`);
}

async function controlsInDialog(dialog: Locator) {
  return dialog.evaluate((root) => {
    const interactive =
      'a[href], button, input, textarea, select, [role="button"], [role="checkbox"], [role="switch"], [role="link"], [role="radio"], [role="tab"]';
    const visible = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && !el.closest('[inert], [aria-hidden="true"]');
    };
    const enabled = (el: Element) => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true';
    const controls = Array.from(root.querySelectorAll<HTMLElement>(interactive)).filter((el) => visible(el) && enabled(el));
    const scrollers = Array.from(root.querySelectorAll<HTMLElement>('div')).filter((el) => {
      const style = getComputedStyle(el);
      return visible(el) && /^(auto|scroll)$/.test(style.overflowY) && el.scrollHeight - el.clientHeight > 1;
    });
    return {
      unreached: controls.filter((el) => !el.dataset.kbdStop).map((el) => el.getAttribute('aria-label') ?? el.textContent?.slice(0, 40)),
      scrollers: scrollers.map((el) => ({
        reached: !!el.dataset.kbdStop,
        tabIndex: el.tabIndex,
        role: el.getAttribute('role'),
        name: document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent ?? null,
      })),
      title: root.querySelector('[role="heading"]')?.textContent ?? null,
    };
  });
}

const FIXTURE_PLANT_ID = '00000000-0000-4000-8000-0000000000b1';
const NEXT_PUSH_ID = 9001;

async function deliverPush(page: Page, messageId: number) {
  await page.evaluate(
    ({ id, plant }) =>
      navigator.serviceWorker.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'olvar:push', payload: { title: 'Sparks', body: `Message ${id}`, plant_id: plant, message_id: id, category: 'MESSAGE' } },
        }),
      ),
    { id: messageId, plant: FIXTURE_PLANT_ID },
  );
}

type Active = { label: string | null; text: string | null; testId: string | null; heading: boolean; inDialog: boolean; marked: boolean };

async function active(page: Page): Promise<Active> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const panel = document.querySelector('[data-testid^="panel-"][role="dialog"]');
    if (!el || el === document.body) return { label: 'BODY', text: null, testId: null, heading: false, inDialog: false, marked: false };
    return {
      label: el.getAttribute('aria-label'),
      text: el.textContent?.trim().slice(0, 60) ?? null,
      testId: el.getAttribute('data-testid'),
      heading: el.getAttribute('role') === 'heading',
      inDialog: !!panel && panel.contains(el),
      marked: el.hasAttribute('data-kbd-mark'),
    };
  });
}

async function tabUntil(page: Page, matches: (stop: Active) => boolean, what: string, backwards = false) {
  for (let i = 0; i < MAX_TAB_STOPS; i++) {
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
    if (matches(await active(page))) return;
  }
  throw new Error(`Tab never reached ${what}`);
}

async function markActive(page: Page) {
  await page.evaluate(() => {
    document.querySelectorAll('[data-kbd-mark]').forEach((el) => el.removeAttribute('data-kbd-mark'));
    document.activeElement?.setAttribute('data-kbd-mark', '');
  });
}

const SWEEP_PROJECTS = [PHONE, 'mbp-1512'] as const;

for (const name of panelNames) {
  test.describe(`keyboard sweep: ${name}`, () => {
    onlyOn(SWEEP_PROJECTS);
    test('opened by keyboard, Tab reaches every control and an overflowing body, wraps both ways, Escape returns focus', async ({ page }) => {
      await openAgent(page, openers[name].scenario);
      const { dialog } = await openByKeyboard(page, name);

      const forward = await tabCycle(page, false);
      expect(
        forward.every((stop) => stop.inDialog),
        JSON.stringify(forward)
      ).toBe(true);

      const found = await controlsInDialog(dialog);
      expect(found.unreached).toEqual([]);
      for (const scroller of found.scrollers) {
        expect(scroller).toMatchObject({
          reached: true,
          tabIndex: 0,
          role: 'region',
        });
        expect(scroller.name).toBeTruthy();
      }

      const backward = await tabCycle(page, true);
      expect(backward.map((stop) => stop.key)).toEqual(
        [...forward]
          .reverse()
          .map((stop) => stop.key)
          .slice(0, backward.length)
      );
      expect(backward.length).toBe(forward.length);

      await page.keyboard.press('Escape');
      await closedAndRestored(page);
    });

    test('Escape closes from every focusable element and returns focus to the opener', async ({ page }) => {
      await openAgent(page, openers[name].scenario);
      const first = await openByKeyboard(page, name);
      const count = (await tabCycle(page, false)).length;
      await page.keyboard.press('Escape');
      await expect(first.dialog).toHaveCount(0);
      await closedAndRestored(page);

      for (let index = 0; index < count; index++) {
        const { dialog } = await openByKeyboard(page, name);
        for (let step = 0; step <= index; step++) await page.keyboard.press('Tab');
        const stop = await currentStop(page);
        expect(stop.inDialog, `stop ${index}`).toBe(true);
        await page.keyboard.press('Escape');
        await expect(dialog, `Escape from ${stop.label}`).toHaveCount(0);
        await closedAndRestored(page);
      }
    });
  });
}

test.describe('panel bodies and text fields', () => {
  onlyOn(SWEEP_PROJECTS);

  for (const name of ['mood', 'care'] as const) {
    test(`${name}: the overflowing body is a named region that End scrolls to its end, then Tab moves on`, async ({ page }) => {
      await openAgent(page);
      const { dialog } = await openByKeyboard(page, name);
      const regionStop = async () => {
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press('Tab');
          if ((await currentStop(page)).region) return true;
        }
        return false;
      };
      const overflowing = await dialog.evaluate((root) =>
        Array.from(root.querySelectorAll('div')).some((el) => /^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight - el.clientHeight > 1)
      );
      if (!overflowing) {
        expect(await dialog.locator('[role="region"], [tabindex="0"]:not(button):not(input):not(textarea)').count()).toBe(0);
        const stops = await tabCycle(page, false);
        expect(stops.some((stop) => stop.region)).toBe(false);
        return;
      }
      expect(await regionStop()).toBe(true);
      const region = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return {
          name: document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent,
          outline: getComputedStyle(el).outlineStyle,
        };
      });
      expect(region.name).toBe(name === 'mood' ? 'How I feel' : 'My care');
      expect(region.outline).not.toBe('none');
      await page.keyboard.press('End');
      await expect
        .poll(() =>
          page.evaluate(() => {
            const el = document.activeElement as HTMLElement;
            return el.scrollHeight - el.clientHeight - el.scrollTop;
          })
        )
        .toBeLessThanOrEqual(1);
      await page.keyboard.press('Home');
      await expect.poll(() => page.evaluate(() => (document.activeElement as HTMLElement).scrollTop)).toBe(0);
      await page.keyboard.press('Tab');
      const next = await currentStop(page);
      expect(next.inDialog).toBe(true);
      expect(next.region).toBe(false);
      await page.keyboard.press('Shift+Tab');
      expect((await currentStop(page)).region).toBe(true);
    });
  }

  test('Log care with no kind selected: from Note, Tab wraps inside the dialog and Escape closes it', async ({ page }) => {
    await openAgent(page);
    const { dialog } = await openByKeyboard(page, 'log-care');
    const note = dialog.getByRole('textbox', { name: 'Note' });
    await note.focus();
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      expect((await currentStop(page)).inDialog).toBe(true);
    }
    await note.focus();
    await page.keyboard.press('Shift+Tab');
    expect((await currentStop(page)).inDialog).toBe(true);
    await note.focus();
    await page.keyboard.press('Escape');
    await closedAndRestored(page);
  });
});

test.describe('Profile name field', () => {
  onlyOn([...SWEEP_PROJECTS, 'fhd-1920']);
  test('Escape from Edit plant profile, Name closes the drawer and returns focus', async ({ page }) => {
    await openAgent(page);
    const { dialog } = await openByKeyboard(page, 'profile');
    await dialog.getByRole('button', { name: 'Edit plant profile' }).click();
    const field = dialog.getByRole('textbox', { name: 'Name' });
    await field.focus();
    await page.keyboard.press('Tab');
    expect((await currentStop(page)).inDialog).toBe(true);
    await field.focus();
    await page.keyboard.press('Escape');
    await closedAndRestored(page);
  });
});

test.describe('Profile views and the time zone picker, keyboard only', () => {
  onlyOn([...SWEEP_PROJECTS, 'fhd-1920']);
  const isPanelHeading = (stop: Active) => stop.heading && stop.inDialog && stop.text === 'Sparks';
  const isTimeZone = (stop: Active) => stop.label === 'Time zone' && stop.inDialog;

  async function openProfileEditor(page: Page, extra: Record<string, string> = {}) {
    await openAgent(page, 'default', extra);
    await tabUntil(page, (stop) => /^Sparks, /.test(stop.label ?? ''), 'the plant name');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Sparks' })).toBeVisible();
    await page.waitForTimeout(SETTLE_MS);
    await tabUntil(page, (stop) => stop.inDialog && stop.testId === 'profile-edit', 'Edit plant profile');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('profile-edit-form')).toBeVisible();
    await expect.poll(async () => isPanelHeading(await active(page))).toBe(true);
    await tabUntil(page, isTimeZone, 'Time zone');
    await markActive(page);
  }

  async function backOnTimeZone(page: Page) {
    await expect(page.getByTestId('timezone-modal')).toHaveCount(0);
    await expect.poll(async () => (await active(page)).marked).toBe(true);
    expect(isTimeZone(await active(page))).toBe(true);
  }

  test('Edit plant profile moves focus into the edit view, and the picker returns focus to Time zone on Escape, Cancel and a choice', async ({ page }) => {
    await openProfileEditor(page);

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('timezone-modal')).toBeVisible();
    await expect.poll(async () => (await active(page)).label).toBe('Search');
    await page.keyboard.press('Escape');
    await backOnTimeZone(page);
    await expect(page.getByRole('dialog', { name: 'Sparks' })).toBeVisible();
    await page.keyboard.press('Tab');
    expect(await active(page)).toMatchObject({ testId: 'profile-edit-cancel', inDialog: true });
    await page.keyboard.press('Shift+Tab');
    expect(isTimeZone(await active(page))).toBe(true);

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('timezone-modal')).toBeVisible();
    await tabUntil(page, (stop) => stop.text === 'Cancel' && !stop.inDialog, 'the picker Cancel button', true);
    await page.keyboard.press('Enter');
    await backOnTimeZone(page);

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('timezone-modal')).toBeVisible();
    await page.keyboard.type('Tokyo');
    await tabUntil(page, (stop) => stop.text === 'Asia/Tokyo' || (stop.text ?? '').startsWith('Asia/Tokyo'), 'Asia/Tokyo');
    await page.keyboard.press('Enter');
    await backOnTimeZone(page);
    await expect(page.getByTestId('profile-edit-timezone')).toContainText('Tokyo');
    await page.keyboard.press('Tab');
    expect(await active(page)).toMatchObject({ testId: 'profile-edit-cancel', inDialog: true });
  });

  async function chooseTokyo(page: Page) {
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('timezone-modal')).toBeVisible();
    await expect.poll(async () => (await active(page)).label).toBe('Search');
    await page.keyboard.type('Tokyo');
    await tabUntil(page, (stop) => (stop.text ?? '').startsWith('Asia/Tokyo'), 'Asia/Tokyo');
    await page.keyboard.press('Enter');
    await backOnTimeZone(page);
  }

  test('Time zone stays out of the tab order while a name change is saving', async ({ page }) => {
    await openProfileEditor(page, { profileSaveDelay: '3000' });
    await tabUntil(page, (stop) => stop.testId === 'profile-edit-name', 'Name', true);
    await page.keyboard.press('End');
    await page.keyboard.type('y');
    await tabUntil(page, (stop) => stop.testId === 'profile-edit-save', 'Save');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('profile-edit-save')).toBeDisabled();
    const zone = page.getByTestId('profile-edit-timezone');
    await expect(zone).toBeDisabled();
    const stops = await tabCycle(page, false);
    expect(stops.map((stop) => stop.label)).not.toContain('Time zone');
    await expect(zone).toBeDisabled();
    await expect(page.getByTestId('profile-edit-form')).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: 'Sparksy' })).toBeVisible();
  });

  for (const delay of [150, 350, 450]) {
    for (const field of ['name', 'time zone']) {
      for (const outcome of ['success', 'failure', 'failure in a short viewport']) {
        test(`delayed Save: ${field}, ${delay} ms, ${outcome}`, async ({ page, viewport }) => {
          if (outcome === 'failure in a short viewport' && viewport) {
            await page.setViewportSize({ width: viewport.width, height: viewport.width === 402 ? 500 : 420 });
          }
          const failed = outcome !== 'success';
          await openProfileEditor(page, { profileSaveDelay: String(delay), profileSaveError: failed ? '1' : '0' });
          if (field === 'name') {
            await tabUntil(page, (stop) => stop.testId === 'profile-edit-name', 'Name', true);
            await page.keyboard.press('End');
            await page.keyboard.type('y');
          } else {
            await chooseTokyo(page);
          }
          await tabUntil(page, (stop) => stop.testId === 'profile-edit-save', 'Save');
          await page.keyboard.press('Enter');
          const save = page.getByTestId('profile-edit-save');
          await expect(save).toBeDisabled();
          if (failed) {
            await expect(page.getByTestId('profile-edit-error')).toBeVisible();
            await expect(page.getByTestId('profile-edit-timezone')).toBeEnabled();
            await expect(save).toBeEnabled();
            await expect(save).toBeFocused();
            await expect(save).toBeInViewport({ ratio: 1 });
          } else {
            await expect(page.getByTestId('profile-edit-form')).toHaveCount(0);
            await expect.poll(() => active(page)).toMatchObject({
              heading: true,
              inDialog: true,
              text: field === 'name' ? 'Sparksy' : 'Sparks',
            });
          }
          await page.keyboard.press('Tab');
          expect(await active(page)).toMatchObject({ inDialog: true, testId: 'profile-panel-close' });
        });
      }
    }
  }

  for (const leave of ['Cancel', 'Save'] as const) {
    test(`${leave} returns from the edit view with focus on the profile heading, and Tab continues inside the drawer`, async ({ page }) => {
      await openProfileEditor(page);
      if (leave === 'Save') await chooseTokyo(page);
      await tabUntil(page, (stop) => stop.testId === (leave === 'Save' ? 'profile-edit-save' : 'profile-edit-cancel'), leave);
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('profile-edit-form')).toHaveCount(0);
      await expect.poll(async () => isPanelHeading(await active(page))).toBe(true);
      await page.keyboard.press('Tab');
      expect((await active(page)).inDialog).toBe(true);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('panel-overlay')).toHaveCount(0);
    });
  }
});

test.describe('in-app banner', () => {
  onlyOn(SWEEP_PROJECTS);
  const banner = (page: Page) => page.getByTestId('in-app-banner');
  const control = (page: Page) => banner(page).getByRole('button');

  test('Tab reaches the banner, it stays while focused, and Enter opens the conversation', async ({ page }) => {
    await openAgent(page, 'unread');
    await expect(banner(page)).toBeVisible();
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await control(page).evaluate((el) => el === document.activeElement);
    }
    expect(reached).toBe(true);
    await page.waitForTimeout(6000);
    await expect(banner(page)).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toHaveCount(0);
  });

  test('Escape on the focused banner dismisses it and returns focus to the control focused before it', async ({ page }) => {
    await openAgent(page, 'unread');
    await expect(banner(page)).toBeVisible();
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.evaluate(() => {
        document.querySelectorAll('[data-kbd-before]').forEach((el) => el.removeAttribute('data-kbd-before'));
        (document.activeElement as HTMLElement | null)?.setAttribute('data-kbd-before', '');
      });
      await page.keyboard.press('Tab');
      reached = await control(page).evaluate((el) => el === document.activeElement);
    }
    expect(reached).toBe(true);
    const before = await page.evaluate(() => document.querySelector('[data-kbd-before]')?.tagName ?? 'BODY');
    await page.keyboard.press('Escape');
    await expect(banner(page)).toHaveCount(0);
    if (before !== 'BODY') {
      await expect.poll(() => page.evaluate(() => document.activeElement?.hasAttribute('data-kbd-before') ?? false)).toBe(true);
    }
  });

  test('Escape from the banner focused from the composer hands focus back to the composer', async ({ page }) => {
    await openAgent(page, 'unread');
    const field = composer(page);
    await field.focus();
    await field.evaluate((el) => el.setAttribute('data-kbd-before', ''));
    await control(page).focus();
    await page.keyboard.press('Escape');
    await expect(banner(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement?.hasAttribute('data-kbd-before') ?? false)).toBe(true);
  });

  test('focus then pointer in and out keeps the banner while focus stays', async ({ page }) => {
    await openAgent(page, 'unread');
    await control(page).focus();
    await control(page).hover();
    await page.mouse.move(2, 400);
    await page.waitForTimeout(6000);
    await expect(banner(page)).toBeVisible();
    await control(page).blur();
    await expect(banner(page)).toHaveCount(0, { timeout: 7000 });
  });

  for (const ending of ['click while hovered', 'Escape while hovered and focused'] as const) {
    test(`a banner ended by ${ending} does not leave the next banner paused`, async ({ page }) => {
      await openAgent(page, 'unread');
      await expect(banner(page)).toBeVisible();
      await control(page).hover();
      if (ending === 'click while hovered') {
        await control(page).click();
      } else {
        await control(page).focus();
        await page.keyboard.press('Escape');
      }
      await expect(banner(page)).toHaveCount(0);
      await page.mouse.move(2, 400);
      await deliverPush(page, NEXT_PUSH_ID);
      await expect(banner(page)).toBeVisible();
      await expect(banner(page)).toContainText(`Message ${NEXT_PUSH_ID}`);
      const shownAt = Date.now();
      await expect(banner(page)).toHaveCount(0, { timeout: 7000 });
      expect(Date.now() - shownAt).toBeGreaterThan(4000);
    });
  }

  test('pointer over then focus leaving keeps the banner while the pointer stays', async ({ page }) => {
    await openAgent(page, 'unread');
    await control(page).hover();
    await control(page).focus();
    await control(page).blur();
    await page.waitForTimeout(6000);
    await expect(banner(page)).toBeVisible();
    await page.mouse.move(2, 400);
    await expect(banner(page)).toHaveCount(0, { timeout: 7000 });
  });
});
