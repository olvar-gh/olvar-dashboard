import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { ease, useReduceMotion } from '@/components/motion';
import { colors, motion, typography } from '@/theme';

export type UnreadDividerProps = {
  label: string;
  read?: boolean;
  onHidden?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function unreadLabel(count: number): string {
  return count === 1 ? '1 new message' : `${count} new messages`;
}

export function UnreadDivider({ label, read = false, onHidden, style, testID }: UnreadDividerProps) {
  const reduced = useReduceMotion();
  const opacity = useSharedValue(1);
  const height = useSharedValue<number | null>(null);
  const measured = useRef(0);
  const [collapsed, setCollapsed] = useState(false);
  const hidden = useRef(onHidden);
  useEffect(() => {
    hidden.current = onHidden;
  });

  useEffect(() => {
    if (!read) return;
    const done = () => {
      setCollapsed(true);
      hidden.current?.();
    };
    const fade = reduced ? motion.reducedMotion.fade : motion.duration.slow;
    opacity.value = withTiming(0, { duration: fade, easing: ease.outSoft });
    height.value = measured.current;
    height.value = withDelay(
      fade,
      withTiming(0, { duration: reduced ? 0 : motion.duration.base, easing: ease.out }, (finished) => {
        if (finished) runOnJS(done)();
      }),
    );
  }, [read, reduced, opacity, height]);

  const animated = useAnimatedStyle(() => (height.value === null ? { opacity: opacity.value } : { opacity: opacity.value, height: height.value }));
  const onLayout = (e: LayoutChangeEvent) => {
    if (!read) measured.current = e.nativeEvent.layout.height;
  };

  if (collapsed) return null;
  return (
    <Animated.View testID={testID} onLayout={onLayout} style={[styles.clip, animated, style]}>
      <View accessible accessibilityRole="text" accessibilityLabel={label} style={styles.row}>
        <View style={styles.rule} />
        <Text style={styles.label}>{label}</Text>
        <View style={styles.rule} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 16 },
  rule: { flex: 1, height: 1, backgroundColor: colors.status.alert },
  label: { ...typography.iosCaption1Emphasized, color: colors.text.primary, textAlign: 'center' },
});
