import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated';

import { motion } from '@/theme';

import { ease } from './config';
import { useReduceMotion } from './ReducedMotion';

export type CrossfadeProps = {
  contentKey: string | number;
  children: ReactNode;
  enterDuration?: number;
  enterDelay?: number;
  exitDuration?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Crossfade({
  contentKey,
  children,
  enterDuration = motion.duration.base,
  enterDelay = 0,
  exitDuration = motion.duration.fast,
  style,
  testID,
}: CrossfadeProps) {
  const reduced = useReduceMotion();
  const fadeIn = reduced ? motion.reducedMotion.fade : enterDuration;
  return (
    <View testID={testID} style={style}>
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={contentKey}
          entering={FadeIn.duration(fadeIn).delay(reduced ? 0 : enterDelay).easing(ease.outSoft)}
          exiting={FadeOut.duration(reduced ? motion.reducedMotion.fade : exitDuration).easing(ease.outSoft)}
        >
          {children}
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}
