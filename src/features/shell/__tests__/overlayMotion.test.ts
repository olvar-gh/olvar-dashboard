import { motion } from '@/theme';

import { contentFrame, overlayExitMs, overlayFrame, scrimFrame } from '../overlayMotion';

describe('overlay motion (M11, M12)', () => {
  it('slides the drawer in from 24 px over 300 ms ease.out and out over 200 ms ease.outSoft', () => {
    expect(overlayFrame('drawer', 'entering', false)).toEqual({
      opacity: 0,
      translateX: 24,
      translateY: 0,
      scale: 1,
      durationMs: 300,
      easing: motion.easing.out,
    });
    expect(overlayFrame('drawer', 'shown', false)).toMatchObject({ opacity: 1, translateX: 0, durationMs: 300 });
    expect(overlayFrame('drawer', 'exiting', false)).toMatchObject({ opacity: 0, translateX: 24, durationMs: 200, easing: motion.easing.outSoft });
    expect(overlayExitMs('drawer', false)).toBe(200);
  });

  it('grows the popover from 0.96 and 4 px over 200 ms and exits over 150 ms', () => {
    expect(overlayFrame('popover', 'entering', false)).toMatchObject({ scale: 0.96, translateY: 4, durationMs: 200 });
    expect(overlayFrame('popover', 'shown', false)).toMatchObject({ scale: 1, translateY: 0, opacity: 1 });
    expect(overlayExitMs('popover', false)).toBe(150);
  });

  it('fades the scrim in over 250 ms and the content after 100 ms with an 8 px rise', () => {
    expect(scrimFrame('shown', false)).toMatchObject({ opacity: 1, durationMs: 250 });
    expect(scrimFrame('exiting', false)).toMatchObject({ opacity: 0, durationMs: 200 });
    expect(contentFrame('entering', false)).toMatchObject({ opacity: 0, translateY: 8 });
    expect(contentFrame('shown', false)).toMatchObject({ opacity: 1, translateY: 0, delayMs: 100, durationMs: 200 });
  });

  it('uses a 150 ms opacity fade without movement under reduced motion', () => {
    for (const kind of ['drawer', 'popover', 'bottom-sheet'] as const) {
      const entering = overlayFrame(kind, 'entering', true);
      expect(entering).toMatchObject({ opacity: 0, translateX: 0, translateY: 0, scale: 1, durationMs: 150 });
      expect(overlayExitMs(kind, true)).toBe(150);
    }
    expect(contentFrame('entering', true)).toMatchObject({ translateY: 0, durationMs: 150 });
    expect(contentFrame('shown', true).delayMs).toBe(0);
    expect(scrimFrame('shown', true).durationMs).toBe(150);
  });
});
