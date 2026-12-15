import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { motion } from '@/theme';

import { ease, springConfig } from './config';
import { useReduceMotion } from './ReducedMotion';

export type PulseProps = {
  trigger: unknown;
  color: string;
  size: number;
  style?: StyleProp<ViewStyle>;
};

export function Pulse({ trigger, color, size, style }: PulseProps) {
  const reduced = useReduceMotion();
  const first = useRef(true);
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    progress.value = 0;
    opacity.value = 0.45;
    if (Platform.OS === 'web') {
      const config = { duration: motion.duration.slow, easing: ease.out };
      progress.value = withDelay(motion.duration.slow, withTiming(1, config));
      opacity.value = withDelay(motion.duration.slow, withTiming(0, config));
    } else {
      progress.value = withSpring(1, springConfig('gentle'));
      opacity.value = withTiming(0, { duration: 450 });
    }
  }, [trigger, reduced, progress, opacity]);

  const animated = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: 1 + progress.value }],
  }));

  return (
    <Animated.View
      testID="pulse-ring"
      aria-hidden
      pointerEvents="none"
      style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: color }, animated, style]}
    />
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 3 },
});
