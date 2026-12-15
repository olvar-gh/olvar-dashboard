import * as Notifications from 'expo-notifications';
import { act, fireEvent, renderHook, screen } from 'expo-router/testing-library';
import { AccessibilityInfo, ScrollView, StyleSheet } from 'react-native';

import type { SkeletonPhase } from '@/components/motion';
import { freshDeviceFlags, renderApp } from '@/components/shell/testing/render-app';
import { FIXTURE_OWNER_ID, FIXTURE_PLANT_ID } from '@/data/fixtures/generate';
import { withHistoryControls } from '@/data/source/fixtureControls';
import type { FixtureSource } from '@/data/source/fixtures';
import { onboardingKey } from '@/features/shell';
import { deviceFlags } from '@/features/shell/deviceFlags';
import { motion } from '@/theme';

import { useSkeletonReveal } from '../ConversationTransition';
import { requestScrollToMessage } from '../messageScroll';

const seenKey = onboardingKey(FIXTURE_OWNER_ID);
const STEP_MS = 10;

function delayHistory(ms: number) {
  return (source: FixtureSource) => {
    const getChatPage = source.getChatPage.bind(source);
    source.getChatPage = (...args) => new Promise((done) => setTimeout(() => done(getChatPage(...args)), ms));
  };
}

async function advance(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

function skeletonShown() {
  return screen.queryByLabelText('Loading the conversation') != null;
}

async function watchSkeleton(totalMs: number, contentId = 'conversation-content') {
  const frames: { at: number; skeleton: boolean; content: boolean; opacity: number | null }[] = [];
  for (let at = 0; at <= totalMs; at += STEP_MS) {
    frames.push({ at, skeleton: skeletonShown(), content: screen.queryByTestId('conversation-messages') != null, opacity: contentOpacity(contentId) });
    await advance(STEP_MS);
  }
  const shown = frames.filter((f) => f.skeleton);
  return {
    shownFor: shown.length ? shown.at(-1)!.at - shown[0].at + STEP_MS : 0,
    overlap: frames.some((f) => f.skeleton && f.content),
    contentAt: frames.find((f) => f.content)?.at ?? null,
    firstOpacity: frames.find((f) => f.opacity != null)?.opacity ?? null,
  };
}

function contentOpacity(contentId: string): number | null {
  const content = screen.queryByTestId(contentId);
  if (!content) return null;
  const opacity = StyleSheet.flatten(content.props.style)?.opacity;
  return typeof opacity === 'number' ? opacity : 1;
}

function reduceMotion(reduced: boolean) {
  return jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduced);
}

const returningUser = () => deviceFlags.set(seenKey, '1');

beforeEach(freshDeviceFlags);
afterEach(() => jest.restoreAllMocks());

describe('conversation while the history loads (iOS)', () => {
  beforeEach(returningUser);

  it('keeps Send disabled and announced as disabled until ready, keeps the draft, then sends it', async () => {
    await renderApp('/', { scenario: 'default', prepare: delayHistory(1600) });
    await advance(300);
    expect(skeletonShown()).toBe(true);
    expect(screen.queryByTestId('conversation-starters')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('composer-input'), 'Hello');
    const send = screen.getByTestId('composer-send');
    expect(send.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(send);
    await advance(50);
    expect(screen.queryByLabelText('You said: Hello')).toBeNull();
    expect(screen.getByTestId('composer-input').props.value).toBe('Hello');
    await advance(1600);
    expect(screen.getByTestId('conversation-messages')).toBeTruthy();
    expect(screen.getByTestId('composer-send').props.accessibilityState).toMatchObject({ disabled: false });
    expect(screen.getByTestId('composer-input').props.value).toBe('Hello');
    await fireEvent.press(screen.getByTestId('composer-send'));
    expect(await screen.findByLabelText('You said: Hello')).toBeTruthy();
  });

  it('keeps the skeleton at least 300 ms when the history arrives 550 ms in, then fades the content in', async () => {
    reduceMotion(false);
    await renderApp('/', { scenario: 'default', prepare: delayHistory(550) });
    const seen = await watchSkeleton(1500);
    expect(seen.shownFor).toBeGreaterThanOrEqual(motion.delay.skeletonMin);
    expect(seen.overlap).toBe(false);
    expect(seen.contentAt).not.toBeNull();
    expect(seen.firstOpacity).toBeLessThan(1);
  });

  it('keeps the minimum time but drops the fade with reduced motion', async () => {
    reduceMotion(true);
    await renderApp('/', { scenario: 'default', prepare: delayHistory(550) });
    const seen = await watchSkeleton(1500);
    expect(seen.shownFor).toBeGreaterThanOrEqual(motion.delay.skeletonMin);
    expect(seen.firstOpacity).toBe(1);
  });

  it('shows instant history without a skeleton or a fade', async () => {
    reduceMotion(false);
    await renderApp('/', { scenario: 'default' });
    const seen = await watchSkeleton(600);
    expect(seen.shownFor).toBe(0);
    expect(seen.firstOpacity).toBe(1);
  });
});

describe('skeleton reveal', () => {
  it('fades in over 200 ms only after a skeleton was shown and only with motion', async () => {
    const hook = await renderHook(({ phase, reduced }: { phase: SkeletonPhase; reduced: boolean }) => useSkeletonReveal(phase, reduced), {
      initialProps: { phase: 'content', reduced: false },
    });
    expect(hook.result.current).toBe(0);
    await hook.rerender({ phase: 'skeleton', reduced: false });
    await hook.rerender({ phase: 'content', reduced: false });
    expect(hook.result.current).toBe(motion.duration.base);
    await hook.rerender({ phase: 'content', reduced: true });
    expect(hook.result.current).toBe(0);
    await hook.rerender({ phase: 'idle', reduced: false });
    await hook.rerender({ phase: 'content', reduced: false });
    expect(hook.result.current).toBe(0);
  });
});

describe('opening a message the conversation has not loaded (iOS)', () => {
  beforeEach(returningUser);

  it('refetches the latest page for a pushed message that Realtime never delivered, and shows it', async () => {
    const app = await renderApp('/', { scenario: 'default' });
    expect(await screen.findByTestId('conversation-messages', {}, { timeout: 4000 })).toBeTruthy();
    const last = app.source.world.chat.at(-1)!;
    const pushed = {
      ...last,
      id: last.id + 1,
      role: 'plant' as const,
      kind: 'text' as const,
      content: 'A message only the push knows about.',
      payload: { suggestions: [] },
      created_at: new Date(Date.parse(last.created_at) + 60_000).toISOString(),
    };
    app.source.world.chat.push(pushed as typeof last);
    expect(screen.queryByLabelText('Sparks said: A message only the push knows about.')).toBeNull();
    await act(async () => {
      requestScrollToMessage(pushed.id);
    });
    await advance(500);
    expect(screen.getByLabelText('Sparks said: A message only the push knows about.')).toBeTruthy();
  });

  it('releases a link to a message that does not exist and jumps to the latest message', async () => {
    const toEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
    await renderApp('/', { scenario: 'unread' });
    await advance(500);
    toEnd.mockClear();
    await act(async () => {
      requestScrollToMessage(99999);
    });
    await advance(500);
    expect(toEnd).toHaveBeenCalled();
  });

  it('jumps to the latest message when a notification link names a missing message before the history loads', async () => {
    const toEnd = jest.spyOn(ScrollView.prototype, 'scrollToEnd');
    requestScrollToMessage(99999);
    await renderApp('/', { scenario: 'unread' });
    await advance(1000);
    expect(toEnd).toHaveBeenCalled();
  });
});

describe('opening a message the tab already has (iOS)', () => {
  beforeEach(returningUser);

  it('refetches before placing it and keeps a stale care card from logging again until the fresh history arrives', async () => {
    const app = await renderApp('/', {
      scenario: 'default',
      prepare: (source) => withHistoryControls(source, { delayMs: 1000, withheldNewest: 5 }),
    });
    for (let step = 0; step < 50 && !screen.queryByTestId('care-card-4-primary'); step++) await advance(100);
    const logCare = jest.spyOn(app.source, 'logCare');
    expect(screen.getByTestId('care-card-4-primary')).toBeTruthy();
    await act(async () => {
      requestScrollToMessage(4);
    });
    await advance(100);
    expect(screen.getByTestId('care-card-4-primary').props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(screen.getByTestId('care-card-4-primary'));
    await advance(50);
    expect(logCare).not.toHaveBeenCalled();
    for (let step = 0; step < 30 && screen.queryByTestId('care-card-4-primary'); step++) await advance(100);
    expect(screen.queryByTestId('care-card-4-primary')).toBeNull();
    expect(screen.getByLabelText(/^Logged: Watered/)).toBeTruthy();
    expect(logCare).not.toHaveBeenCalled();
  });
});

describe('first visit on iOS', () => {
  it('keeps the skeleton, the draft and a disabled Send, with no starters, while a link refetches an empty cached page', async () => {
    reduceMotion(false);
    const pages: number[] = [];
    await renderApp('/?message=1', {
      scenario: 'default',
      prepare: (source) => {
        withHistoryControls(source, { delayMs: 3000, withheldNewest: 9 });
        const getChatPage = source.getChatPage.bind(source);
        source.getChatPage = async (...args) => {
          const page = await getChatPage(...args);
          pages.push(page.length);
          return page;
        };
      },
    });
    let triedToSend = false;
    for (let step = 0; step < 300 && !screen.queryByTestId('conversation-messages'); step++) {
      await advance(100);
      expect(screen.queryByTestId('onboarding-screen')).toBeNull();
      expect(screen.queryByTestId('conversation-starters')).toBeNull();
      expect(screen.queryByTestId('conversation-empty')).toBeNull();
      if (!triedToSend && pages.includes(0)) {
        triedToSend = true;
        await advance(400);
        expect(skeletonShown()).toBe(true);
        await fireEvent.changeText(screen.getByTestId('composer-input'), 'Hello');
        expect(screen.getByTestId('composer-send').props.accessibilityState).toMatchObject({ disabled: true });
        await fireEvent.press(screen.getByTestId('composer-send'));
        await advance(50);
        expect(screen.queryByLabelText('You said: Hello')).toBeNull();
      }
    }
    expect(triedToSend).toBe(true);
    expect(screen.getByTestId('conversation-messages')).toBeTruthy();
    expect(screen.getByTestId('composer-input').props.value).toBe('Hello');
    expect(screen.queryByLabelText('You said: Hello')).toBeNull();
    expect(deviceFlags.get(seenKey)).toBeNull();
  });

  it('shows the starters once a link to a missing message finds the history really empty', async () => {
    reduceMotion(false);
    await renderApp('/?message=1', { scenario: 'empty' });
    for (let step = 0; step < 100 && !screen.queryByTestId('conversation-empty'); step++) await advance(100);
    expect(screen.getByTestId('conversation-empty')).toBeTruthy();
    expect(screen.getByTestId('conversation-starters')).toBeTruthy();
  });

  it.each(['default', 'empty'] as const)('crossfades from the skeleton after delayed %s history', async (scenario) => {
    reduceMotion(false);
    await renderApp('/', { scenario, prepare: delayHistory(550) });
    const seen = await watchSkeleton(1000, 'agent-home-content');
    expect(seen.shownFor).toBeGreaterThanOrEqual(motion.delay.skeletonMin);
    expect(seen.firstOpacity).toBeLessThan(1);
    expect(screen.getByTestId(scenario === 'empty' ? 'onboarding-screen' : 'conversation-messages')).toBeTruthy();
    expect(deviceFlags.get(seenKey)).toBe(scenario === 'empty' ? null : '1');
  });

  it('keeps the minimum without a fade for reduced motion', async () => {
    reduceMotion(true);
    await renderApp('/', { prepare: delayHistory(550) });
    const seen = await watchSkeleton(1000, 'agent-home-content');
    expect(seen.shownFor).toBeGreaterThanOrEqual(motion.delay.skeletonMin);
    expect(seen.firstOpacity).toBe(1);
  });

  it('skips the skeleton and records the decision when history is instant', async () => {
    reduceMotion(false);
    const app = await renderApp('/');
    const seen = await watchSkeleton(600, 'agent-home-content');
    expect(seen.shownFor).toBe(0);
    expect(deviceFlags.get(seenKey)).toBe('1');
    expect(seen.firstOpacity).toBe(1);
    await app.unmount();
    await renderApp('/', { prepare: delayHistory(1600) });
    await advance(300);
    expect(screen.getByTestId('composer-input')).toBeTruthy();
    expect(skeletonShown()).toBe(true);
  });

  it('opens a link to a withheld message and leaves Meet for the next ordinary visit', async () => {
    const app = await renderApp('/?message=3', {
      scenario: 'thirsty',
      prepare: (source) => withHistoryControls(source, { delayMs: 0, withheldNewest: 3 }),
    });
    expect(await screen.findByTestId('care-card-3')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-screen')).toBeNull();
    expect(deviceFlags.get(seenKey)).toBeNull();
    await app.unmount();
    await renderApp('/', { scenario: 'empty' });
    expect(await screen.findByTestId('onboarding-screen')).toBeTruthy();
  });

  it.each(['launch', 'Meet'])('opens a notification at %s and refreshes the empty page without marking it seen', async (from) => {
    const mock = (Notifications as unknown as typeof import('../../../../__mocks__/expo-notifications')).__mock;
    const data = { plant_id: FIXTURE_PLANT_ID, message_id: 3 };
    const request: Notifications.NotificationRequest = {
      identifier: `first-visit-${from}`,
      trigger: null,
      content: {
        title: 'Sparks', subtitle: null, body: 'Water me today?', data, categoryIdentifier: 'MESSAGE',
        sound: null, badge: null, attachments: [], launchImageName: null, threadIdentifier: null,
      },
    };
    const response = { notification: { date: Date.now(), request }, actionIdentifier: Notifications.DEFAULT_ACTION_IDENTIFIER };
    if (from === 'launch') mock.setLastResponse(response);
    await renderApp('/', {
      scenario: 'thirsty',
      prepare: (source) => withHistoryControls(source, { delayMs: 0, withheldNewest: 3 }),
    });
    if (from === 'Meet') {
      expect(await screen.findByTestId('onboarding-screen')).toBeTruthy();
      await act(async () => mock.respond(response));
    }
    expect(await screen.findByTestId('care-card-3')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-screen')).toBeNull();
    expect(deviceFlags.get(seenKey)).toBeNull();
  });
});
