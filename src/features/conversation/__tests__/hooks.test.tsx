import { act, renderHook } from '@testing-library/react-native';

import { useCountdown, useDelayedFlag } from '../useConversation';

describe('conversation timing hooks', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the typing indicator only after the 300 ms wait and hides it at once', async () => {
    const { result, rerender } = await renderHook(({ on }: { on: boolean }) => useDelayedFlag(on, 300), { initialProps: { on: true } });
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
    await rerender({ on: false });
    expect(result.current).toBe(false);
  });

  it('never shows the indicator for a reply faster than the wait', async () => {
    const { result, rerender } = await renderHook(({ on }: { on: boolean }) => useDelayedFlag(on, 300), { initialProps: { on: true } });
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    await rerender({ on: false });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(result.current).toBe(false);
  });

  it('counts the rate limit down from retry_after and ends it', async () => {
    const { result } = await renderHook(() => useCountdown());
    expect(result.current.secondsLeft).toBe(0);
    await act(async () => {
      result.current.start(3);
    });
    expect(result.current.secondsLeft).toBe(3);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.secondsLeft).toBeCloseTo(2, 0);
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(result.current.secondsLeft).toBe(0);
  });
});
