import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { springConfig, useReduceMotion } from '@/components/motion';
import type { PanelName } from '@/features/shell';
import { motion } from '@/theme';

export function useWidgetTransition(current: PanelName | null, kind: PanelName) {
  const reduced = useReduceMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));

  useEffect(() => {
    if (current !== kind || reduced) {
      scale.set(withSpring(1, springConfig('gentle')));
      opacity.set(withTiming(1, { duration: motion.duration.fast }));
    }
  }, [current, kind, reduced, scale, opacity]);

  function start(_node: unknown) {
    if (!reduced && Platform.OS === 'ios') {
      scale.set(withSpring(1.04, springConfig('gentle')));
      opacity.set(withTiming(0, { duration: motion.duration.fast }));
    }
    return null;
  }
  return { start, style };
}
