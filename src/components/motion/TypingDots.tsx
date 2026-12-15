import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { colors, motion } from '@/theme';

import { ease } from './config';
import { useReduceMotion } from './ReducedMotion';

export type TypingDotsProps = {
  color?: string;
  size?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export const TYPING_DOT_DELAY = 160;

export function TypingDots({ color = colors.text.tertiary, size = 7, gap = 5, style, testID }: TypingDotsProps) {
  const reduced = useReduceMotion();
  return (
    <View testID={testID} aria-hidden style={[styles.row, { gap, height: size + 4 }, style]}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} index={i} reduced={reduced} color={color} size={size} />
      ))}
    </View>
  );
}

function Dot({ index, reduced, color, size }: { index: number; reduced: boolean; color: string; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduced) {
      cancelAnimation(t);
      t.value = 0;
      return;
    }
    t.value = withDelay(
      index * TYPING_DOT_DELAY,
      withRepeat(withTiming(1, { duration: motion.loop.typing / 2, easing: ease.wave }), -1, true),
    );
    return () => cancelAnimation(t);
  }, [index, reduced, t]);
  const animated = useDotStyle(t, reduced);
  return <Animated.View testID="typing-dot" style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, animated]} />;
}

function useDotStyle(t: SharedValue<number>, reduced: boolean) {
  return useAnimatedStyle(() =>
    reduced
      ? { opacity: motion.reducedMotion.staticOpacity, transform: [{ translateY: 0 }] }
      : { opacity: 0.3 + 0.7 * t.value, transform: [{ translateY: -2 * t.value }] },
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
