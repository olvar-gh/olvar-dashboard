import { act, renderHook } from '@testing-library/react-native';

import { usePanelSwap } from '../usePanelSwap';

type Props = { name: string | null; params: Record<string, string> };

const first = { scope: 'a' };
const second = { scope: 'b' };

async function mount(initial: Props) {
  return renderHook(({ name, params }: Props) => usePanelSwap(name, params, 200), { initialProps: initial });
}

describe('usePanelSwap', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('opens a panel without a crossfade', async () => {
    const hook = await mount({ name: null, params: first });
    await hook.rerender({ name: 'mood', params: first });
    expect(hook.result.current).toEqual({ current: { name: 'mood', params: first }, leaving: null, entering: false });
  });

  it('keeps the outgoing panel with its own params while the incoming one fades in, then drops it', async () => {
    const hook = await mount({ name: 'mood', params: first });
    await hook.rerender({ name: 'pairing', params: second });
    expect(hook.result.current).toEqual({
      current: { name: 'pairing', params: second },
      leaving: { name: 'mood', params: first },
      entering: true,
    });
    await act(async () => jest.advanceTimersByTime(20));
    expect(hook.result.current.entering).toBe(false);
    expect(hook.result.current.leaving?.name).toBe('mood');
    await act(async () => jest.advanceTimersByTime(200));
    expect(hook.result.current).toEqual({ current: { name: 'pairing', params: second }, leaving: null, entering: false });
  });

  it('updates params in place without a crossfade', async () => {
    const hook = await mount({ name: 'mood', params: first });
    await hook.rerender({ name: 'mood', params: second });
    expect(hook.result.current).toEqual({ current: { name: 'mood', params: second }, leaving: null, entering: false });
  });

  it('swapping back during the fade keeps the other panel leaving', async () => {
    const hook = await mount({ name: 'mood', params: first });
    await hook.rerender({ name: 'pairing', params: first });
    await hook.rerender({ name: 'mood', params: first });
    expect(hook.result.current.current?.name).toBe('mood');
    expect(hook.result.current.leaving?.name).toBe('pairing');
    await act(async () => jest.advanceTimersByTime(300));
    expect(hook.result.current.leaving).toBeNull();
  });

  it('clears everything when the panel closes', async () => {
    const hook = await mount({ name: 'mood', params: first });
    await hook.rerender({ name: 'pairing', params: first });
    await hook.rerender({ name: null, params: first });
    expect(hook.result.current).toEqual({ current: null, leaving: null, entering: false });
  });
});
