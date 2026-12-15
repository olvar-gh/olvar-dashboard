import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Text } from 'react-native';
import { FadeIn, FadeOut, Keyframe } from 'react-native-reanimated';

import { motion } from '@/theme';

import {
  AnimatedNumber,
  CheckmarkDraw,
  Enter,
  enterSpec,
  Crossfade,
  digitCells,
  entering,
  exiting,
  haptic,
  MotionPressable,
  ReducedMotionProvider,
  SkeletonBlock,
  SkeletonSwitch,
  TypingDots,
  useReduceMotion,
  useSkeletonPhase,
} from '..';
import { enterDelay } from '../presets.shared';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('presets', () => {
  it('staggers a burst 60 ms apart with the index capped at 3', () => {
    expect([0, 1, 2, 3, 7].map((index) => enterDelay('message', { index }))).toEqual([0, 60, 120, 180, 180]);
  });

  it('starts new chips 120 ms after the reply, 40 ms apart', () => {
    expect([0, 1, 2].map((index) => enterDelay('chip', { index }))).toEqual([120, 160, 200]);
  });

  it('starts panel content 100 ms after its container', () => {
    expect(enterDelay('panelContent')).toBe(motion.delay.innerContent);
  });

  it('turns every entrance into a 150 ms fade with reduced motion', () => {
    for (const kind of ['message', 'eventRow', 'chip', 'popover', 'banner', 'panelContent', 'hero', 'heroItem', 'fade'] as const) {
      const anim = entering(kind, { reduced: true }) as unknown as { durationV?: number };
      expect(anim).toBeInstanceOf(FadeIn);
      expect(anim.durationV).toBe(150);
    }
  });

  it('turns every exit into a 150 ms fade with reduced motion', () => {
    for (const kind of ['fade', 'chip', 'popover', 'banner', 'typing'] as const) {
      const anim = exiting(kind, { reduced: true }) as unknown as { durationV?: number };
      expect(anim).toBeInstanceOf(FadeOut);
      expect(anim.durationV).toBe(150);
    }
  });

  it('uses the spec durations for exits', () => {
    expect((exiting('chip') as unknown as { durationV: number }).durationV).toBe(150);
    expect((exiting('banner') as unknown as { durationV: number }).durationV).toBe(200);
    expect(exiting('banner')).toBeInstanceOf(Keyframe);
  });

  it('springs entrances on iOS (custom layout animation functions)', () => {
    expect(typeof entering('message')).toBe('function');
    expect(typeof entering('message', { own: true })).toBe('function');
  });
});

describe('useReduceMotion', () => {
  it('follows the provider override', async () => {
    const on = await renderHook(() => useReduceMotion(), {
      wrapper: ({ children }) => <ReducedMotionProvider reduced>{children}</ReducedMotionProvider>,
    });
    expect(on.result.current).toBe(true);
    const off = await renderHook(() => useReduceMotion(), {
      wrapper: ({ children }) => <ReducedMotionProvider reduced={false}>{children}</ReducedMotionProvider>,
    });
    expect(off.result.current).toBe(false);
  });
});

describe('haptic', () => {
  it('maps the spec moments to expo-haptics', () => {
    haptic('selection');
    haptic('impactLight');
    haptic('success');
    haptic('error');
    expect(Haptics.selectionAsync).toHaveBeenCalled();
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('error');
  });
});

describe('MotionPressable', () => {
  it('presses, plays its haptic and reports the pressed state', async () => {
    const onPress = jest.fn();
    await render(
      <MotionPressable accessibilityLabel="Go" onPress={onPress} haptic="selection">
        {({ pressed }) => <Text>{pressed ? 'down' : 'up'}</Text>}
      </MotionPressable>,
    );
    expect(screen.getByText('up')).toBeTruthy();
    await fireEvent(screen.getByRole('button', { name: 'Go' }), 'pressIn');
    expect(screen.getByText('down')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });
});

describe('AnimatedNumber', () => {
  it('keys digits by position so only changed digits re-enter', () => {
    expect(digitCells(12)).toEqual([
      { key: '1:1', char: '1' },
      { key: '0:2', char: '2' },
    ]);
    expect(digitCells(13).map((c) => c.key)).toEqual(['1:1', '0:3']);
  });

  it('reads the whole value to screen readers', async () => {
    const view = await render(<AnimatedNumber value={12} suffix="-day streak" testID="n" />);
    expect(screen.getByLabelText('12-day streak')).toBeTruthy();
    await view.rerender(<AnimatedNumber value={13} suffix="-day streak" testID="n" />);
    expect(screen.getByLabelText('13-day streak')).toBeTruthy();
  });
});

describe('TypingDots', () => {
  it('draws three dots', async () => {
    await render(<TypingDots />);
    expect(screen.getAllByTestId('typing-dot', { includeHiddenElements: true })).toHaveLength(3);
  });

  it('shows static dots at 60 % with reduced motion', async () => {
    await render(
      <ReducedMotionProvider reduced>
        <TypingDots />
      </ReducedMotionProvider>,
    );
    for (const dot of screen.getAllByTestId('typing-dot', { includeHiddenElements: true })) {
      expect(flat(dot.props.style).opacity).toBe(0.6);
    }
  });
});

describe('Crossfade', () => {
  it('shows the content for the current key', async () => {
    const view = await render(
      <Crossfade contentKey="a">
        <Text>Remind me at 18:00</Text>
      </Crossfade>,
    );
    await view.rerender(
      <Crossfade contentKey="b">
        <Text>Reminder set for 18:00</Text>
      </Crossfade>,
    );
    expect(screen.getByText('Reminder set for 18:00')).toBeTruthy();
  });
});

describe('CheckmarkDraw', () => {
  it('renders the final state without animating', async () => {
    await render(<CheckmarkDraw animate={false} testID="check" />);
    expect(flat(screen.getByTestId('check', { includeHiddenElements: true }).props.style).width).toBe(36);
  });
});

describe('skeleton', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('never shows a skeleton for content within 150 ms', async () => {
    const { result, rerender } = await renderHook(({ loading }: { loading: boolean }) => useSkeletonPhase(loading), { initialProps: { loading: true } });
    expect(result.current).toBe('idle');
    await act(() => jest.advanceTimersByTime(100));
    await rerender({ loading: false });
    expect(result.current).toBe('content');
  });

  it('shows the skeleton after 150 ms and keeps it at least 300 ms', async () => {
    const { result, rerender } = await renderHook(({ loading }: { loading: boolean }) => useSkeletonPhase(loading), { initialProps: { loading: true } });
    await act(() => jest.advanceTimersByTime(150));
    expect(result.current).toBe('skeleton');
    await act(() => jest.advanceTimersByTime(50));
    await rerender({ loading: false });
    expect(result.current).toBe('skeleton');
    await act(() => jest.advanceTimersByTime(249));
    expect(result.current).toBe('skeleton');
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('content');
  });

  it('switches from the skeleton to the content', async () => {
    const view = await render(
      <SkeletonSwitch loading skeleton={<SkeletonBlock testID="block" />}>
        <Text>Loaded</Text>
      </SkeletonSwitch>,
    );
    await act(() => jest.advanceTimersByTime(150));
    expect(screen.getByLabelText('Loading')).toBeTruthy();
    await view.rerender(
      <SkeletonSwitch loading={false} skeleton={<SkeletonBlock testID="block" />}>
        <Text>Loaded</Text>
      </SkeletonSwitch>,
    );
    await act(() => jest.advanceTimersByTime(300));
    expect(screen.getByText('Loaded')).toBeTruthy();
  });

  it('holds the shimmer still at 60 % with reduced motion', async () => {
    await render(
      <ReducedMotionProvider reduced>
        <SkeletonBlock testID="block" />
      </ReducedMotionProvider>,
    );
    expect(flat(screen.getByTestId('block', { includeHiddenElements: true }).props.style).opacity).toBe(0.6);
  });
});

describe('Enter', () => {
  it('starts from the spec values and ends visible', async () => {
    expect(enterSpec('message')).toMatchObject({ translateY: 8, scale: 1, webMs: 200 });
    expect(enterSpec('message', true).scale).toBe(0.98);
    expect(enterSpec('hero')).toMatchObject({ scale: 0.92, webMs: 300 });
    await render(
      <Enter kind="message" testID="e">
        <Text>Hi</Text>
      </Enter>,
    );
    expect(flat(screen.getByTestId('e').props.style).transform).toEqual([{ translateY: 8 }, { scale: 1 }]);
  });

  it('does not animate content that is already there (history)', async () => {
    await render(
      <Enter kind="message" animate={false} testID="e">
        <Text>Old</Text>
      </Enter>,
    );
    expect(flat(screen.getByTestId('e').props.style)).toMatchObject({ opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] });
  });

  it('only fades with reduced motion', async () => {
    await render(
      <ReducedMotionProvider reduced>
        <Enter kind="popover" testID="e">
          <Text>Menu</Text>
        </Enter>
      </ReducedMotionProvider>,
    );
    expect(flat(screen.getByTestId('e').props.style).transform).toEqual([{ translateY: 0 }, { scale: 1 }]);
  });

  it('uses only built-in fades for web layout entrances', () => {
    const web = jest.requireActual('../presets.web') as typeof import('../presets.web');
    const anim = web.entering('message', { index: 2 }) as unknown as { durationV: number; delayV: number };
    expect(anim).toBeInstanceOf(FadeIn);
    expect(anim.durationV).toBe(200);
    expect(anim.delayV).toBe(120);
  });
});
