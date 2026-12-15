import { useEffect, type ReactNode } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type WithSpringConfig } from 'react-native-reanimated';

import { motion } from '@/theme';

import { ease, iosFade, springConfig } from './config';
import { enterDelay } from './presets.shared';
import type { EnterKind } from './presets.types';
import { useReduceMotion } from './ReducedMotion';

type Spec = { translateY: number; scale: number; webMs: number; spring: WithSpringConfig };

export function enterSpec(kind: EnterKind, own = false): Spec {
  const { rise, riseSmall } = motion.distance;
  const smooth = springConfig('smooth');
  const snappy = springConfig('snappy');
  switch (kind) {
    case 'message':
      return { translateY: rise, scale: own ? 0.98 : 1, webMs: motion.duration.base, spring: smooth };
    case 'eventRow':
      return { translateY: 0, scale: motion.scale.popoverEnter, webMs: motion.duration.base, spring: smooth };
    case 'chip':
      return { translateY: riseSmall, scale: 1, webMs: motion.duration.base, spring: snappy };
    case 'popover':
      return { translateY: riseSmall, scale: motion.scale.popoverEnter, webMs: motion.duration.base, spring: snappy };
    case 'banner':
      return Platform.OS === 'web'
        ? { translateY: -rise, scale: motion.scale.popoverEnter, webMs: motion.duration.moderate, spring: snappy }
        : { translateY: -120, scale: 1, webMs: motion.duration.moderate, spring: snappy };
    case 'panelContent':
      return { translateY: rise, scale: 1, webMs: motion.duration.base, spring: smooth };
    case 'hero':
      return { translateY: 0, scale: motion.scale.heroAvatar, webMs: motion.duration.slow, spring: springConfig('gentle') };
    case 'heroItem':
      return { translateY: riseSmall, scale: 1, webMs: motion.duration.base, spring: smooth };
    case 'fade':
      return { translateY: 0, scale: 1, webMs: motion.duration.base, spring: smooth };
  }
}

export type EnterProps = {
  kind: EnterKind;
  index?: number;
  delay?: number;
  own?: boolean;
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  testID?: string;
};

export function Enter({ kind, index = 0, delay = 0, own = false, animate = true, style, children, testID }: EnterProps) {
  const reduced = useReduceMotion();
  const spec = enterSpec(kind, own);
  const still = !animate;
  const opacity = useSharedValue(still ? 1 : 0);
  const translateY = useSharedValue(still || reduced ? 0 : spec.translateY);
  const scale = useSharedValue(still || reduced ? 1 : spec.scale);

  useEffect(() => {
    if (still) return;
    const wait = enterDelay(kind, { index, delay });
    if (reduced) {
      opacity.value = withDelay(wait, withTiming(1, { duration: motion.reducedMotion.fade }));
      return;
    }
    if (Platform.OS === 'web') {
      const t = { duration: spec.webMs, easing: ease.out };
      opacity.value = withDelay(wait, withTiming(1, t));
      translateY.value = withDelay(wait, withTiming(0, t));
      scale.value = withDelay(wait, withTiming(1, t));
    } else {
      opacity.value = withDelay(wait, withTiming(1, iosFade));
      translateY.value = withDelay(wait, withSpring(0, spec.spring));
      scale.value = withDelay(wait, withSpring(1, kind === 'message' && own ? springConfig('snappy') : spec.spring));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animated = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));
  return (
    <Animated.View testID={testID} style={[own && kind === 'message' ? ownOrigin : null, animated, style]}>
      {children}
    </Animated.View>
  );
}

const ownOrigin: ViewStyle = { transformOrigin: 'bottom right' };
