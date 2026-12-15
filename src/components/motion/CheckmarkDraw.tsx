import { useEffect } from 'react';
import { Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors, motion } from '@/theme';

import { ease, springConfig } from './config';
import { useReduceMotion } from './ReducedMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const CHECK_PATH = 'M5.5 11.5 L9.5 15.5 L16.5 7';
export const CHECK_LENGTH = 17;

export type CheckmarkDrawProps = {
  size?: number;
  color?: string;
  checkColor?: string;
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function CheckmarkDraw({
  size = 36,
  color = colors.brand.sage,
  checkColor = colors.surface.card,
  animate = true,
  style,
  testID,
}: CheckmarkDrawProps) {
  const reduced = useReduceMotion();
  const still = reduced || !animate;
  const circle = useSharedValue(still ? 1 : 0.6);
  const draw = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (still) {
      circle.value = 1;
      draw.value = 1;
      return;
    }
    circle.value =
      Platform.OS === 'web'
        ? withTiming(1, { duration: motion.duration.moderate, easing: ease.out })
        : withSpring(1, springConfig('bouncy'));
    draw.value = withDelay(motion.duration.base, withTiming(1, { duration: motion.duration.moderate, easing: ease.out }));
  }, [still, circle, draw]);

  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: circle.value }] }));
  const pathProps = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LENGTH * (1 - draw.value) }));
  const glyph = (size * 22) / 36;

  return (
    <Animated.View
      testID={testID}
      aria-hidden
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }, circleStyle, style]}
    >
      <Svg width={glyph} height={glyph} viewBox="0 0 22 22" fill="none">
        <AnimatedPath
          d={CHECK_PATH}
          stroke={checkColor}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={CHECK_LENGTH}
          animatedProps={pathProps}
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
