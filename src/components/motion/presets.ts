import {
  FadeIn,
  withDelay,
  withSpring,
  withTiming,
  type EntryExitAnimationFunction,
  type WithSpringConfig,
} from 'react-native-reanimated';

import { motion } from '@/theme';

import { iosFade, springConfig } from './config';
import { enterDelay, exiting, reducedEnter } from './presets.shared';
import type { EnterKind, EnterOptions, LayoutAnim } from './presets.types';

export { exiting } from './presets.shared';
export type * from './presets.types';

type From = { opacity?: number; translateY?: number; scale?: number };

function springIn(from: From, delayMs: number, move: WithSpringConfig, scaleSpring: WithSpringConfig = move): EntryExitAnimationFunction {
  const { translateY = 0, scale = 1 } = from;
  return () => {
    'worklet';
    return {
      initialValues: { opacity: from.opacity ?? 0, transform: [{ translateY }, { scale }] },
      animations: {
        opacity: withDelay(delayMs, withTiming(1, iosFade)),
        transform: [
          { translateY: withDelay(delayMs, withSpring(0, move)) },
          { scale: withDelay(delayMs, withSpring(1, scaleSpring)) },
        ],
      },
    };
  };
}

export function entering(kind: EnterKind, options: EnterOptions = {}): LayoutAnim {
  const delay = enterDelay(kind, options);
  if (options.reduced) return reducedEnter(delay);
  const smooth = springConfig('smooth');
  switch (kind) {
    case 'message':
      return options.own
        ? springIn({ translateY: motion.distance.rise, scale: 0.98 }, delay, smooth, springConfig('snappy'))
        : springIn({ translateY: motion.distance.rise }, delay, smooth);
    case 'eventRow':
      return springIn({ scale: motion.scale.popoverEnter }, delay, smooth);
    case 'chip':
      return springIn({ translateY: motion.distance.riseSmall }, delay, springConfig('snappy'));
    case 'popover':
      return springIn({ translateY: motion.distance.riseSmall, scale: motion.scale.popoverEnter }, delay, springConfig('snappy'));
    case 'banner':
      return springIn({ opacity: 1, translateY: -120 }, delay, springConfig('snappy'));
    case 'panelContent':
      return springIn({ translateY: motion.distance.rise }, delay, smooth);
    case 'hero':
      return springIn({ scale: motion.scale.heroAvatar }, delay, springConfig('gentle'));
    case 'heroItem':
      return springIn({ translateY: motion.distance.riseSmall }, delay, smooth);
    case 'fade':
      return FadeIn.duration(motion.iosTiming.fade).delay(delay);
  }
}

export const presets = { entering, exiting };
