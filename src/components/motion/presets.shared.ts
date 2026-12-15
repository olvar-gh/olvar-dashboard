import { FadeIn, FadeOut, Keyframe } from 'react-native-reanimated';

import { motion } from '@/theme';

import { ease } from './config';
import type { EnterKind, EnterOptions, ExitKind, ExitOptions, LayoutAnim } from './presets.types';

export function enterDelay(kind: EnterKind, { index = 0, delay = 0 }: EnterOptions = {}): number {
  switch (kind) {
    case 'message':
      return delay + motion.burstDelay(index);
    case 'chip':
      return delay + 120 + Math.max(0, index) * motion.delay.chipStagger;
    case 'panelContent':
      return delay + motion.delay.innerContent;
    default:
      return delay;
  }
}

export function reducedEnter(delay: number): LayoutAnim {
  return FadeIn.duration(motion.reducedMotion.fade).delay(delay);
}

export function exiting(kind: ExitKind, { reduced = false, index = 0 }: ExitOptions = {}): LayoutAnim {
  if (reduced) return FadeOut.duration(motion.reducedMotion.fade);
  switch (kind) {
    case 'chip':
      return new Keyframe({
        0: { opacity: 1, transform: [{ translateY: 0 }] },
        100: { opacity: 0, transform: [{ translateY: motion.distance.riseSmall }], easing: ease.outSoft },
      })
        .duration(motion.duration.fast)
        .delay(Math.max(0, index) * motion.delay.chipStagger);
    case 'popover':
      return new Keyframe({
        0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
        100: {
          opacity: 0,
          transform: [{ translateY: motion.distance.riseSmall }, { scale: motion.scale.popoverEnter }],
          easing: ease.outSoft,
        },
      }).duration(motion.duration.fast);
    case 'banner':
      return new Keyframe({
        0: { opacity: 1, transform: [{ translateY: 0 }] },
        100: { opacity: 0, transform: [{ translateY: -16 }], easing: ease.outSoft },
      }).duration(motion.duration.base);
    case 'typing':
    case 'fade':
      return FadeOut.duration(motion.duration.fast);
  }
}
