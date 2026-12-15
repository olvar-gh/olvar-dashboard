import { act, renderHook } from '@testing-library/react-native';

import { usePresence } from '../usePresence';

describe('usePresence', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('enters on the next frame and stays rendered until the exit finishes', async () => {
    const hook = await renderHook(({ value }: { value: string | null }) => usePresence(value, 200), { initialProps: { value: null as string | null } });
    expect(hook.result.current).toEqual({ value: null, phase: 'exiting' });

    await hook.rerender({ value: 'mood' });
    expect(hook.result.current).toEqual({ value: 'mood', phase: 'entering' });
    await act(async () => jest.advanceTimersByTime(20));
    expect(hook.result.current).toEqual({ value: 'mood', phase: 'shown' });

    await hook.rerender({ value: null });
    expect(hook.result.current).toEqual({ value: 'mood', phase: 'exiting' });
    await act(async () => jest.advanceTimersByTime(199));
    expect(hook.result.current.value).toBe('mood');
    await act(async () => jest.advanceTimersByTime(1));
    expect(hook.result.current.value).toBeNull();
  });

  it('swaps the content of an open panel without a new entrance', async () => {
    const hook = await renderHook(({ value }: { value: string | null }) => usePresence(value, 200), { initialProps: { value: 'mood' as string | null } });
    await act(async () => jest.advanceTimersByTime(20));
    await hook.rerender({ value: 'care' });
    expect(hook.result.current).toEqual({ value: 'care', phase: 'shown' });
  });

  it('reopens during the exit without unmounting', async () => {
    const hook = await renderHook(({ value }: { value: string | null }) => usePresence(value, 200), { initialProps: { value: 'mood' as string | null } });
    await act(async () => jest.advanceTimersByTime(20));
    await hook.rerender({ value: null });
    await hook.rerender({ value: 'mood' });
    expect(hook.result.current).toEqual({ value: 'mood', phase: 'shown' });
    await act(async () => jest.advanceTimersByTime(300));
    expect(hook.result.current.value).toBe('mood');
  });
});
