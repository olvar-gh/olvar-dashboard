import { useEffect, useRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { IconBadge, widgetLabel, type CareWidgetProps, type InsightWidgetProps } from '@/components/agent';
import { AnimatedNumber, MotionPressable, timing, useReduceMotion } from '@/components/motion';
import { agentRadius, boxShadow, colors, elevation, motion, typography } from '@/theme';

export function PhonePill(props: CareWidgetProps | InsightWidgetProps) {
  const care = props.kind === 'care';
  const streak = care ? props.streakDays : 0;
  const previous = useRef(streak);
  const reduced = useReduceMotion();
  const scale = useSharedValue(1);
  const bump = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  useEffect(() => {
    if (streak > previous.current && !reduced) {
      const half = timing(motion.duration.moderate / 2);
      scale.set(withSequence(withTiming(1.04, half), withTiming(1, half)));
    }
    previous.current = streak;
  }, [streak, reduced, scale]);
  return (
    <Animated.View style={bump}>
      <MotionPressable
        accessibilityLabel={widgetLabel(props)}
        accessibilityHint="Opens details"
        testID={props.testID}
        onPress={props.onPress}
        haptic="impactLight"
        pressScale="card"
        style={({ hovered }) => [styles.pill, hovered && styles.hovered]}
      >
        <IconBadge
          icon={care ? 'sprout' : 'sparkle'} size={32} glyph={care ? 20 : 14}
          tint={care ? colors.brand.sageTint : colors.data.lightTint} color={colors.brand.olive}
        />
        {care ? (
          <AnimatedNumber value={props.streakDays} suffix={props.streakDays === 1 ? ' day' : ' days'} style={styles.label} />
        ) : (
          <Text style={styles.label}>{props.newCount ? `${props.newCount} new` : 'Insights'}</Text>
        )}
      </MotionPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46,
    padding: 6, paddingRight: 14, backgroundColor: colors.surface.card,
    borderRadius: agentRadius.pill, borderWidth: 1, borderColor: colors.border.subtle,
    boxShadow: boxShadow(elevation.floating),
  },
  hovered: { boxShadow: boxShadow(elevation.cardHover) },
  label: { ...typography.iosFootnoteEmphasized, color: colors.text.primary },
});
