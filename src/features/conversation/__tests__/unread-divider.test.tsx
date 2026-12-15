import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { boundaryLoaded, dividerFor, MARK_READ_RETRY_MS, markReadRetryDelay, useAppActive, useUnreadDivider } from '../useUnreadDivider';

type Unread = { unread_count: number; first_unread_id: number | null };

const mockUnread: { current: Unread | undefined } = { current: undefined };
const mockMark = jest.fn(async (id: number) => id);

jest.mock('@/data', () => ({
  useChatUnread: () => ({ data: mockUnread.current }),
  useMarkChatRead: () => ({ mutateAsync: mockMark }),
}));

type Props = {
  atEnd: boolean;
  visible: boolean;
  lastMessageId: number | null;
  oldestMessageId?: number | null;
  hasOlder?: boolean;
  loadOlder?: () => void;
};

const noLoad = () => undefined;

async function renderDivider(initial: Props) {
  return renderHook(
    (props: Props) => useUnreadDivider({ ready: true, oldestMessageId: 1, hasOlder: false, loadOlder: noLoad, ...props }),
    { initialProps: initial },
  );
}

describe('unread divider', () => {
  it('loads older pages until the first unread message is in the list before marking anything read', async () => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockUnread.current = { unread_count: 51, first_unread_id: 1 };
    const loadOlder = jest.fn();
    const props = { atEnd: true, visible: true, lastMessageId: 51, oldestMessageId: 2, hasOlder: true, loadOlder };
    const { result, rerender } = await renderDivider(props);
    expect(loadOlder).toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockMark).not.toHaveBeenCalled();
    expect(result.current.divider).toEqual({ firstId: 1, count: 51, read: false });

    await rerender({ ...props, oldestMessageId: 1, hasOlder: false });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(mockMark).toHaveBeenCalledWith(51);
    jest.useRealTimers();
  });

  it('keeps marking new replies read when the divider never got to play its fade', async () => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockUnread.current = { unread_count: 2, first_unread_id: 10 };
    const { result, rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 11 });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(mockMark).toHaveBeenCalledWith(11);
    expect(result.current.divider?.read).toBe(true);

    mockUnread.current = { unread_count: 1, first_unread_id: 12 };
    await act(async () => {
      await rerender({ atEnd: true, visible: true, lastMessageId: 12 });
    });
    expect(mockMark).toHaveBeenLastCalledWith(12);
    jest.useRealTimers();
  });

  beforeEach(() => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockUnread.current = { unread_count: 2, first_unread_id: 10 };
  });
  afterEach(() => jest.useRealTimers());

  it('never marks messages read while a panel or sheet covers the conversation', async () => {
    const { result, rerender } = await renderDivider({ atEnd: true, visible: false, lastMessageId: 11 });
    expect(result.current.divider).toEqual({ firstId: 10, count: 2, read: false });
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockMark).not.toHaveBeenCalled();
    expect(result.current.divider?.read).toBe(false);

    await rerender({ atEnd: true, visible: true, lastMessageId: 11 });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(mockMark).toHaveBeenCalledWith(11);
    expect(result.current.divider?.read).toBe(true);
  });

  it('does not mark live messages read behind a panel either', async () => {
    mockUnread.current = { unread_count: 0, first_unread_id: null };
    const { rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 11 });
    mockUnread.current = { unread_count: 1, first_unread_id: 12 };
    await rerender({ atEnd: true, visible: false, lastMessageId: 12 });
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockMark).not.toHaveBeenCalled();
  });

  it('marks a live message read at once when the reader is at the bottom', async () => {
    mockUnread.current = { unread_count: 0, first_unread_id: null };
    const { result, rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 11 });
    mockUnread.current = { unread_count: 1, first_unread_id: 12 };
    await act(async () => {
      await rerender({ atEnd: true, visible: true, lastMessageId: 12 });
    });
    expect(mockMark).toHaveBeenCalledWith(12);
    expect(result.current.divider).toBeNull();
  });

  it('creates and updates a divider for replies that arrive while the reader is scrolled up', async () => {
    mockUnread.current = { unread_count: 0, first_unread_id: null };
    const { result, rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 11 });
    expect(result.current.divider).toBeNull();

    mockUnread.current = { unread_count: 1, first_unread_id: 12 };
    await rerender({ atEnd: false, visible: true, lastMessageId: 12 });
    expect(result.current.divider).toEqual({ firstId: 12, count: 1, read: false });

    mockUnread.current = { unread_count: 2, first_unread_id: 12 };
    await rerender({ atEnd: false, visible: true, lastMessageId: 13 });
    expect(result.current.divider).toEqual({ firstId: 12, count: 2, read: false });
    expect(mockMark).not.toHaveBeenCalled();

    await rerender({ atEnd: true, visible: true, lastMessageId: 13 });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(mockMark).toHaveBeenCalledWith(13);
    expect(result.current.divider).toEqual({ firstId: 12, count: 2, read: true });
  });

  it('starts a new divider for a later batch after the first one was read', async () => {
    const { result, rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 11 });
    await act(async () => {
      jest.advanceTimersByTime(1500);
    });
    expect(result.current.divider?.read).toBe(true);
    await act(async () => result.current.onHidden());
    expect(result.current.divider).toBeNull();

    await rerender({ atEnd: false, visible: true, lastMessageId: 11 });
    expect(result.current.divider).toBeNull();

    mockUnread.current = { unread_count: 1, first_unread_id: 14 };
    await rerender({ atEnd: false, visible: true, lastMessageId: 14 });
    expect(result.current.divider).toEqual({ firstId: 14, count: 1, read: false });
  });

  it('ignores unread counts that only lag behind a successful read', () => {
    expect(dividerFor({ unread_count: 2, first_unread_id: 10 }, 11)).toBeNull();
    expect(dividerFor({ unread_count: 1, first_unread_id: 12 }, 11)).toEqual({ firstId: 12, count: 1, read: false });
    expect(dividerFor({ unread_count: 0, first_unread_id: null }, null)).toBeNull();
  });
});

describe('marking read after a failure', () => {
  afterEach(() => {
    mockMark.mockImplementation(async (id: number) => id);
    jest.useRealTimers();
  });

  it('backs off between retries and caps the delay', () => {
    expect(MARK_READ_RETRY_MS).toEqual([2_000, 4_000, 8_000, 16_000, 30_000]);
    expect([1, 2, 3, 4, 5, 9].map(markReadRetryDelay)).toEqual([2_000, 4_000, 8_000, 16_000, 30_000, 30_000]);
  });

  it('retries a transient failure while the reader stays at the bottom, then fades the divider', async () => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockMark.mockRejectedValueOnce(new Error('offline'));
    mockUnread.current = { unread_count: 1, first_unread_id: 1 };
    const { result } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 1 });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1500);
    });
    expect(mockMark).toHaveBeenCalledTimes(1);
    expect(result.current.divider).toEqual({ firstId: 1, count: 1, read: false });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1999);
    });
    expect(mockMark).toHaveBeenCalledTimes(1);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(mockMark).toHaveBeenCalledTimes(2);
    expect(result.current.divider).toEqual({ firstId: 1, count: 1, read: true });
  });

  it('stops retrying once the reader leaves the bottom or the screen', async () => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockMark.mockRejectedValue(new Error('offline'));
    mockUnread.current = { unread_count: 1, first_unread_id: 1 };
    const props = { atEnd: true, visible: true, lastMessageId: 1 };
    const { rerender, unmount } = await renderDivider(props);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1500);
    });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    expect(mockMark).toHaveBeenCalledTimes(2);
    await rerender({ ...props, atEnd: false });
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300_000);
    });
    expect(mockMark).toHaveBeenCalledTimes(2);
    await rerender(props);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1500);
    });
    expect(mockMark).toHaveBeenCalledTimes(3);
    await unmount();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(300_000);
    });
    expect(mockMark).toHaveBeenCalledTimes(3);
  });

  it('retries a failed read of a live message that arrived without a divider', async () => {
    jest.useFakeTimers();
    mockMark.mockClear();
    mockUnread.current = { unread_count: 0, first_unread_id: null };
    const { rerender } = await renderDivider({ atEnd: true, visible: true, lastMessageId: 5 });
    mockMark.mockRejectedValueOnce(new Error('offline'));
    mockUnread.current = { unread_count: 1, first_unread_id: 6 };
    await act(async () => {
      await rerender({ atEnd: true, visible: true, lastMessageId: 6 });
    });
    expect(mockMark).toHaveBeenLastCalledWith(6);
    const calls = mockMark.mock.calls.length;
    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    expect(mockMark.mock.calls.length).toBe(calls + 1);
    expect(mockMark).toHaveBeenLastCalledWith(6);
  });
});

describe('app activity', () => {
  it('reads as inactive while the app is in the background and active again on return', async () => {
    let listener: (state: AppStateStatus) => void = () => undefined;
    const add = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      listener = handler as (state: AppStateStatus) => void;
      return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
    });
    const { result } = await renderHook(() => useAppActive());
    expect(result.current).toBe(true);
    await act(async () => listener('background'));
    expect(result.current).toBe(false);
    await act(async () => listener('active'));
    expect(result.current).toBe(true);
    add.mockRestore();
  });
});

describe('boundaryLoaded', () => {
  const divider = { firstId: 5, count: 3, read: false };

  it('waits while the first unread message is older than the loaded page and more pages exist', () => {
    expect(boundaryLoaded(divider, 6, true)).toBe(false);
    expect(boundaryLoaded(divider, 5, true)).toBe(true);
    expect(boundaryLoaded(divider, 6, false)).toBe(true);
    expect(boundaryLoaded(null, 6, true)).toBe(true);
    expect(boundaryLoaded({ ...divider, read: true }, 6, true)).toBe(true);
  });
});
