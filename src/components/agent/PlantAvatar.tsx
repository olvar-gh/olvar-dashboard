import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ease, iosColour, Pulse, useReduceMotion } from '@/components/motion';
import OlvarMark from '@/components/shell/assets/OlvarMark';
import { colors, moodColors, motion, type Mood } from '@/theme';

export type PlantAvatarSize = 28 | 32 | 48 | 56 | 80 | 96 | 112 | 160;

export type PlantAvatarProps = {
  size?: PlantAvatarSize;
  mood?: Mood | null;
  pulseOnChange?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function avatarGeometry(size: number) {
  return {
    mark: { left: size * 0.2912, top: size * 0.2156, width: size * 0.4176, height: size * 0.5271 },
    dot: (size * 30) / 96,
    ring: size / 32,
  };
}

export function PlantAvatar({ size = 48, mood, pulseOnChange = false, accessibilityLabel, style, testID }: PlantAvatarProps) {
  const g = avatarGeometry(size);
  const color = mood ? moodColors[mood] : null;
  const labelled = accessibilityLabel !== undefined;
  return (
    <View
      testID={testID}
      accessible={labelled}
      accessibilityRole={labelled ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      aria-hidden={!labelled}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, style]}
    >
      <OlvarMark style={[styles.mark, g.mark]} width={g.mark.width} height={g.mark.height} />
      {color ? <StatusDot color={color} size={g.dot} ring={g.ring} pulse={pulseOnChange} /> : null}
    </View>
  );
}

function StatusDot({ color, size, ring, pulse }: { color: string; size: number; ring: number; pulse: boolean }) {
  const reduced = useReduceMotion();
  const previous = useRef(color);
  const from = useSharedValue(color);
  const to = useSharedValue(color);
  const progress = useSharedValue(1);

  useEffect(() => {
    if (previous.current === color) return;
    from.value = previous.current;
    to.value = color;
    previous.current = color;
    progress.value = 0;
    progress.value = withTiming(
      1,
      reduced
        ? { duration: motion.reducedMotion.fade }
        : Platform.OS === 'web'
          ? { duration: motion.duration.slow, easing: ease.outSoft }
          : iosColour,
    );
  }, [color, reduced, from, to, progress]);

  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [from.value, to.value]),
  }));

  return (
    <View style={[styles.dotSlot, { width: size, height: size }]}>
      {pulse ? <Pulse trigger={color} color={color} size={size} /> : null}
      <Animated.View
        testID="plant-avatar-dot"
        style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: ring, borderColor: colors.surface.card }, fill]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { backgroundColor: colors.brand.sageTint },
  mark: { position: 'absolute' },
  dotSlot: { position: 'absolute', right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
