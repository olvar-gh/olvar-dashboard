import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Keyboard, type KeyboardEvent, type KeyboardEventName } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { keyboardOverlap, useKeyboardHeight } from '../useKeyboardHeight';

const WINDOW = 874;
const metrics = { frame: { x: 0, y: 0, width: 402, height: WINDOW }, insets: { top: 62, left: 0, right: 0, bottom: 34 } };

function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

function event(height: number, screenY: number, duration = 250): KeyboardEvent {
  return {
    duration,
    easing: 'keyboard',
    endCoordinates: { height, screenY, screenX: 0, width: 402 },
    startCoordinates: { height, screenY: WINDOW, screenX: 0, width: 402 },
    isEventFromThisApp: true,
  } as KeyboardEvent;
}

describe('keyboardOverlap', () => {
  it('measures how much of the window the keyboard covers', () => {
    expect(keyboardOverlap(event(336, WINDOW - 336), WINDOW)).toBe(336);
    expect(keyboardOverlap(event(336, WINDOW - 120), WINDOW)).toBe(120);
  });

  it('is zero once the keyboard frame is off screen, as after an interactive swipe down', () => {
    expect(keyboardOverlap(event(336, WINDOW), WINDOW)).toBe(0);
    expect(keyboardOverlap(event(336, WINDOW + 10), WINDOW)).toBe(0);
  });
});

describe('useKeyboardHeight', () => {
  const handlers = new Map<KeyboardEventName, ((e: KeyboardEvent) => void)[]>();
  const emit = (name: KeyboardEventName, e: KeyboardEvent) => handlers.get(name)?.forEach((handler) => handler(e));

  beforeEach(() => {
    handlers.clear();
    jest.spyOn(Keyboard, 'addListener').mockImplementation((name, handler) => {
      handlers.set(name, [...(handlers.get(name) ?? []), handler as (e: KeyboardEvent) => void]);
      return { remove: jest.fn() } as unknown as ReturnType<typeof Keyboard.addListener>;
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('follows show, frame changes and hide', async () => {
    const { result } = await renderHook(() => useKeyboardHeight(), { wrapper });
    await act(async () => emit('keyboardWillShow', event(336, WINDOW - 336)));
    expect(result.current).toBe(336);
    await act(async () => emit('keyboardWillChangeFrame', event(380, WINDOW - 380)));
    expect(result.current).toBe(380);
    await act(async () => emit('keyboardWillHide', event(380, WINDOW)));
    expect(result.current).toBe(0);
  });

  it('settles at zero when an interactive dismissal only reports the frame change or did hide', async () => {
    const { result } = await renderHook(() => useKeyboardHeight(), { wrapper });
    await act(async () => emit('keyboardWillShow', event(336, WINDOW - 336)));
    await act(async () => emit('keyboardWillChangeFrame', event(336, WINDOW)));
    expect(result.current).toBe(0);
    await act(async () => emit('keyboardWillShow', event(336, WINDOW - 336)));
    await act(async () => emit('keyboardDidHide', event(336, WINDOW, 0)));
    expect(result.current).toBe(0);
  });
});
