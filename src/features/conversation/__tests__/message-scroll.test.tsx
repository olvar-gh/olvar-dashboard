import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DataProvider, useLogCare, usePlant, type CareLogResult } from '@/data';
import { advance, renderWithData, settle } from '@/data/testing/render-with-data';

import {
  eventMessageId, heldLogMessages, MAX_LAYOUT_ATTEMPTS, MAX_RESOLVE_STEPS, nextTargetStep, pendingLogScroll, requestScrollToMessage, RETRY_MS,
  subscribeScrollRequests, useCheckingOpenedMessage, useLoggedCareScroll, useMessageScrollTarget, type LoggedCare,
  type ScrollRequestOptions,
} from '../messageScroll';

const stops: (() => void)[] = [];

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  jest.useRealTimers();
});

function useQuickLog() {
  return { log: useLogCare(), plantId: usePlant().data?.id };
}

function result(eventId: number | null): CareLogResult {
  const messages = eventId == null ? [] : [{ id: eventId, role: 'event' }, { id: eventId + 1, role: 'plant' }];
  return { replayed: false, events: [], messages } as unknown as CareLogResult;
}

function log(submittedAt: number, eventId: number | null, sourceMessageId: number | null = null): LoggedCare {
  return {
    submittedAt,
    variables: { kinds: ['watered'], source_message_id: sourceMessageId, idempotency_key: `key-${submittedAt}` },
    data: result(eventId),
  };
}

function listen() {
  const received: number[] = [];
  const refreshes: boolean[] = [];
  const stop = subscribeScrollRequests((id, { refresh }) => {
    received.push(id);
    refreshes.push(refresh);
  });
  stops.push(stop);
  return { received, refreshes, stop };
}

describe('scroll after Log care', () => {
  it('picks the event row of the newest quick-action log not handled yet', () => {
    expect(pendingLogScroll([log(10, 40), log(20, 50)], 0)).toEqual({ submittedAt: 20, messageId: 50 });
    expect(pendingLogScroll([log(10, 40), log(20, 50)], 20)).toBeNull();
    expect(eventMessageId(result(null))).toBeNull();
  });

  it('holds back the rows of quick-action logs not released yet, never those of a chat card', () => {
    expect([...heldLogMessages([log(10, 40), log(20, 50)], 10)]).toEqual([50, 51]);
    expect(heldLogMessages([log(10, 40)], 10).size).toBe(0);
    expect(heldLogMessages([log(30, 60, 7)], 0).size).toBe(0);
  });

  it('keeps the logged rows out of the conversation until the panel closes, then releases them once', async () => {
    const { received } = listen();
    let panelOpen = true;
    const hook = await renderWithData(() => {
      const quick = useQuickLog();
      const held = useLoggedCareScroll(panelOpen);
      return { ...quick, held };
    }, { scenario: 'default' });
    await settle(() => !!hook.result.current.plantId);
    expect(hook.result.current.held.size).toBe(0);
    let logged!: CareLogResult;
    await act(async () => {
      logged = await hook.result.current.log.mutateAsync({ kinds: ['watered', 'moved'], source: 'quick_action' });
    });
    await advance(10);
    const ids = logged.messages.map((m) => m.id);
    expect(ids.length).toBeGreaterThan(0);
    expect([...hook.result.current.held].sort()).toEqual([...ids].sort());
    panelOpen = false;
    await hook.rerender({});
    expect(hook.result.current.held.size).toBe(0);
    await advance(10);
    expect(received).toEqual([logged.messages.find((m) => m.role === 'event')!.id]);
    panelOpen = true;
    await hook.rerender({});
    expect(hook.result.current.held.size).toBe(0);
  });

  it('never scrolls for a care card logged inside the chat', () => {
    expect(pendingLogScroll([log(30, 60, 7)], 0)).toBeNull();
  });

  it('scrolls once to the new event row when the panel closes, even if the reader was scrolled up', async () => {
    const { received, refreshes } = listen();
    let panelOpen = true;
    const hook = await renderWithData(() => {
      const quick = useQuickLog();
      useLoggedCareScroll(panelOpen);
      return quick;
    }, { scenario: 'default' });
    await settle(() => !!hook.result.current.plantId);
    let logged!: CareLogResult;
    await act(async () => {
      logged = await hook.result.current.log.mutateAsync({ kinds: ['watered', 'moved'], source: 'quick_action' });
    });
    await advance(10);
    expect(received).toEqual([]);
    panelOpen = false;
    await hook.rerender({});
    await advance(10);
    const eventId = logged.messages.find((m) => m.role === 'event')!.id;
    expect(received).toEqual([eventId]);
    expect(refreshes).toEqual([false]);
    panelOpen = true;
    await hook.rerender({});
    panelOpen = false;
    await hook.rerender({});
    await advance(10);
    expect(received).toEqual([eventId]);
  });

  it('does not scroll for a failed or a pending log', async () => {
    const { received } = listen();
    let panelOpen = true;
    const hook = await renderWithData(() => {
      const quick = useQuickLog();
      useLoggedCareScroll(panelOpen);
      return quick;
    }, { scenario: 'default' });
    await settle(() => !!hook.result.current.plantId);
    hook.source.logCare = async () => {
      throw new Error('down');
    };
    await act(async () => {
      await hook.result.current.log.mutateAsync({ kinds: ['watered'] }).catch(() => undefined);
    });
    hook.source.logCare = () => new Promise(() => undefined);
    await act(async () => {
      hook.result.current.log.mutate({ kinds: ['misted'] });
    });
    panelOpen = false;
    await hook.rerender({});
    await advance(50);
    expect(received).toEqual([]);
  });

  it('ignores logs that succeeded before the conversation mounted', async () => {
    const hook = await renderWithData(useQuickLog, { scenario: 'default' });
    await settle(() => !!hook.result.current.plantId);
    await act(async () => {
      await hook.result.current.log.mutateAsync({ kinds: ['watered'] });
    });
    const { received } = listen();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DataProvider source={hook.source} queryClient={hook.queryClient}>
        {children}
      </DataProvider>
    );
    await renderHook(() => useLoggedCareScroll(false), { wrapper });
    await advance(50);
    expect(received).toEqual([]);
  });
});

describe('requestScrollToMessage', () => {
  it('delivers to the conversation, or keeps one request until it subscribes', () => {
    requestScrollToMessage(5);
    const later = listen();
    expect(later.received).toEqual([5]);
    requestScrollToMessage(6);
    expect(later.received).toEqual([5, 6]);
    expect(later.refreshes).toEqual([true, true]);
  });

  it('scrolls a local request to a loaded message without refetching and retries until it is laid out', async () => {
    const t = await renderTarget({ messageIds: [10, 11, 12], scrollTo: jest.fn().mockReturnValueOnce(false).mockReturnValue(true) });
    await request(11, { refresh: false });
    expect(t.result.current).toBe(11);
    await tick(200);
    expect(t.props.scrollTo.mock.calls).toEqual([[11], [11]]);
    expect(t.result.current).toBeNull();
    expect(t.props.loadOlder).not.toHaveBeenCalled();
    expect(t.props.refreshLatest).not.toHaveBeenCalled();
    expect(t.props.onUnresolved).not.toHaveBeenCalled();
  });

  it('loads older pages for a local request until the requested message is in the list', async () => {
    const page = deferred();
    const t = await renderTarget({ messageIds: [20, 21], hasOlder: true, loadOlder: jest.fn(() => page.promise) });
    await request(3, { refresh: false });
    await tick(10);
    expect(t.props.loadOlder).toHaveBeenCalledTimes(1);
    expect(t.props.scrollTo).not.toHaveBeenCalled();
    await t.update({ messageIds: [3, 4, 20, 21], hasOlder: false });
    await act(async () => page.resolve());
    await tick(10);
    expect(t.props.scrollTo).toHaveBeenCalledWith(3);
    expect(t.props.refreshLatest).not.toHaveBeenCalled();
  });

  it('refetches the latest page for a message newer than the newest loaded row, then shows it', async () => {
    const latest = deferred();
    const t = await renderTarget({ messageIds: [1, 2, 9], refreshLatest: jest.fn(() => latest.promise) });
    await request(10);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    await tick(500);
    expect(t.props.onUnresolved).not.toHaveBeenCalled();
    await t.update({ messageIds: [1, 2, 9, 10] });
    await act(async () => latest.resolve());
    await tick(10);
    expect(t.props.scrollTo).toHaveBeenCalledWith(10);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.onUnresolved).not.toHaveBeenCalled();
    expect(t.result.current).toBeNull();
  });

  it('releases a request for a message that does not exist and jumps to the latest message', async () => {
    const t = await renderTarget({ messageIds: [1, 2, 9] });
    await request(99999);
    await tick(10);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
    expect(t.props.scrollTo).not.toHaveBeenCalled();
    expect(t.result.current).toBeNull();
  });

  it('releases a missing older message once no older pages remain', async () => {
    const page = deferred();
    const t = await renderTarget({ messageIds: [20, 21], hasOlder: true, loadOlder: jest.fn(() => page.promise) });
    await request(3);
    await t.update({ messageIds: [5, 6, 20, 21], hasOlder: false });
    await act(async () => page.resolve());
    await tick(10);
    expect(t.props.loadOlder).toHaveBeenCalledTimes(1);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
    expect(t.result.current).toBeNull();
  });

  it('gives up after a bounded number of page loads', async () => {
    const t = await renderTarget({ messageIds: [1000, 1001], hasOlder: true });
    await request(3, { refresh: false });
    for (let page = 1; page <= MAX_RESOLVE_STEPS + 2; page++) {
      await t.update({ messageIds: [1000 - page * 10, 1000, 1001] });
      await tick(1);
    }
    expect(t.props.loadOlder).toHaveBeenCalledTimes(MAX_RESOLVE_STEPS);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
    expect(t.result.current).toBeNull();
  });

  it('counts the opening refresh of an external request within the bounded page loads', async () => {
    const t = await renderTarget({ messageIds: [1000, 1001], hasOlder: true });
    await request(3);
    for (let page = 1; page <= MAX_RESOLVE_STEPS + 2; page++) {
      await t.update({ messageIds: [1000 - page * 10, 1000, 1001] });
      await tick(1);
    }
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.loadOlder).toHaveBeenCalledTimes(MAX_RESOLVE_STEPS - 1);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
  });

  it('refetches before placing an external open even when the message is already loaded, and guards card actions until then', async () => {
    const latest = deferred();
    const checking = await renderHook(() => useCheckingOpenedMessage());
    const t = await renderTarget({ messageIds: [1, 2, 3, 4], refreshLatest: jest.fn(() => latest.promise) });
    await request(4);
    await tick(10);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.scrollTo).not.toHaveBeenCalled();
    expect(checking.result.current).toBe(true);
    await t.update({ messageIds: [1, 2, 3, 4, 5, 6] });
    await act(async () => latest.resolve());
    await tick(10);
    expect(checking.result.current).toBe(false);
    expect(t.props.scrollTo).toHaveBeenCalledWith(4);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.result.current).toBeNull();
  });

  it('releases the card guard when the refresh fails and still places the cached message', async () => {
    const checking = await renderHook(() => useCheckingOpenedMessage());
    const t = await renderTarget({ messageIds: [1, 2, 3, 4], refreshLatest: jest.fn(() => Promise.reject(new Error('offline'))) });
    await request(4);
    await tick(10);
    expect(checking.result.current).toBe(false);
    expect(t.props.scrollTo).toHaveBeenCalledWith(4);
  });

  it('releases the claim when a loaded message never lays out', async () => {
    const t = await renderTarget({ messageIds: [10, 11], scrollTo: jest.fn().mockReturnValue(false) });
    await request(11);
    await tick(RETRY_MS * (MAX_LAYOUT_ATTEMPTS + 2));
    expect(t.props.scrollTo).toHaveBeenCalledTimes(MAX_LAYOUT_ATTEMPTS);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
    expect(t.result.current).toBeNull();
  });

  it('waits for the conversation to be ready and survives a failed refetch', async () => {
    const t = await renderTarget({ ready: false, messageIds: [], refreshLatest: jest.fn().mockRejectedValue(new Error('down')) });
    await request(7);
    expect(t.props.onRequest).toHaveBeenCalledWith(7);
    await tick(500);
    expect(t.props.refreshLatest).not.toHaveBeenCalled();
    await t.update({ ready: true, messageIds: [1, 2] });
    await tick(10);
    expect(t.props.refreshLatest).toHaveBeenCalledTimes(1);
    expect(t.props.onUnresolved).toHaveBeenCalledTimes(1);
  });

  it('plans each step from what is loaded', () => {
    const base = { messageIds: [5, 6, 7], refreshed: false, hasOlder: true, loadingOlder: false, steps: 0 };
    expect(nextTargetStep({ ...base, target: 6 })).toBe('scroll');
    expect(nextTargetStep({ ...base, target: 9 })).toBe('refresh');
    expect(nextTargetStep({ ...base, target: 9, refreshed: true })).toBe('give-up');
    expect(nextTargetStep({ ...base, target: 2 })).toBe('older');
    expect(nextTargetStep({ ...base, target: 2, loadingOlder: true })).toBe('wait');
    expect(nextTargetStep({ ...base, target: 2, hasOlder: false })).toBe('refresh');
    expect(nextTargetStep({ ...base, target: 2, steps: MAX_RESOLVE_STEPS })).toBe('give-up');
    expect(nextTargetStep({ ...base, target: 6, mustRefresh: true })).toBe('refresh');
    expect(nextTargetStep({ ...base, target: 6, mustRefresh: true, loadingOlder: true })).toBe('wait');
    expect(nextTargetStep({ ...base, target: 6, mustRefresh: true, refreshed: true })).toBe('scroll');
  });
});

type TargetProps = Parameters<typeof useMessageScrollTarget>[0];

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function request(messageId: number, options?: ScrollRequestOptions) {
  await act(async () => {
    requestScrollToMessage(messageId, options);
  });
}

async function tick(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

async function renderTarget(overrides: Partial<TargetProps>) {
  const props = {
    ready: true,
    messageIds: [] as readonly number[],
    hasOlder: false,
    loadingOlder: false,
    loadOlder: jest.fn().mockResolvedValue(undefined),
    refreshLatest: jest.fn().mockResolvedValue(undefined),
    scrollTo: jest.fn().mockReturnValue(true),
    onRequest: jest.fn(),
    onUnresolved: jest.fn(),
    ...overrides,
  } as TargetProps & Record<'loadOlder' | 'refreshLatest' | 'scrollTo' | 'onRequest' | 'onUnresolved', jest.Mock>;
  const hook = await renderHook((p: TargetProps) => useMessageScrollTarget(p), { initialProps: props });
  return {
    props,
    result: hook.result,
    update: async (patch: Partial<TargetProps>) => {
      Object.assign(props, patch);
      await hook.rerender({ ...props });
    },
  };
}
