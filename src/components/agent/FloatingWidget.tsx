import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Icon } from '@/components/icons';
import { AnimatedNumber, Crossfade, ease, MotionPressable, useReduceMotion } from '@/components/motion';
import { agentRadius, boxShadow, colors, elevation, moodColors, motion, typography, type Mood } from '@/theme';

import { IconBadge, MoodDot } from './shared';

export type WidgetForm = 'compact' | 'collapsed';

type Common = {
  form: WidgetForm;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type MoodWidgetProps = Common & {
  kind: 'mood';
  mood: Mood;
  headline: string;
  detail?: string;
};

export type CareWidgetProps = Common & {
  kind: 'care';
  streakDays: number;
  detail?: string;
};

export type InsightWidgetProps = Common & {
  kind: 'insight';
  title: string;
  detail?: string;
  newCount?: number;
};

export type FloatingWidgetProps = MoodWidgetProps | CareWidgetProps | InsightWidgetProps;

export function widgetLabel(props: FloatingWidgetProps): string {
  switch (props.kind) {
    case 'mood':
      return ['How I feel', props.headline, props.detail].filter(Boolean).join('. ');
    case 'care':
      return ['My care', `${props.streakDays}-day care streak`, props.detail].filter(Boolean).join('. ');
    case 'insight':
      return ['Insight', insightCompactLabel(props.newCount), props.title].filter(Boolean).join('. ');
  }
}

export function insightCompactLabel(newCount = 0): string {
  if (newCount <= 0) return 'Insights';
  return newCount === 1 ? '1 new insight' : `${newCount} new insights`;
}

export function FloatingWidget(props: FloatingWidgetProps) {
  const { form, onPress, style, testID } = props;
  const compact = form === 'compact';
  const bump = useStreakBump(props.kind === 'care' ? props.streakDays : null);
  return (
    <Animated.View style={[bump, compact ? styles.compactWrap : styles.collapsedWrap, style]}>
      <MotionPressable
        accessibilityLabel={widgetLabel(props)}
        accessibilityHint="Opens details"
        onPress={onPress}
        disabled={!onPress}
        haptic="impactLight"
        pressScale="card"
        hoverLift={!compact}
        testID={testID}
        style={({ hovered }) => [
          styles.surface,
          compact ? styles.pill : styles.card,
          compact && props.kind !== 'mood' && styles.pillWithBadge,
          compact ? null : props.kind === 'mood' ? styles.moodCard : styles.stackCard,
          hovered && styles.hovered,
        ]}
      >
        {compact ? <CompactContent {...props} /> : <CollapsedContent {...props} />}
      </MotionPressable>
    </Animated.View>
  );
}

function CompactContent(props: FloatingWidgetProps) {
  switch (props.kind) {
    case 'mood':
      return (
        <>
          <MoodDot color={moodColors[props.mood]} size={10} />
          <Crossfade contentKey={props.headline}>
            <Text numberOfLines={1} style={styles.compactLabel}>
              {props.headline}
            </Text>
          </Crossfade>
        </>
      );
    case 'care':
      return (
        <>
          <IconBadge icon="sprout" size={32} glyph={20} color={colors.brand.olive} />
          <AnimatedNumber value={props.streakDays} suffix="-day streak" style={styles.compactLabel} />
        </>
      );
    case 'insight':
      return (
        <>
          <IconBadge icon="sparkle" size={32} glyph={14} tint={colors.data.lightTint} color={colors.brand.olive} />
          <Text numberOfLines={1} style={styles.compactLabel}>
            {insightCompactLabel(props.newCount)}
          </Text>
        </>
      );
  }
}

function CollapsedContent(props: FloatingWidgetProps) {
  switch (props.kind) {
    case 'mood':
      return (
        <>
          <MoodDot color={moodColors[props.mood]} size={10} />
          <View style={styles.moodText}>
            <Crossfade contentKey={`${props.headline}|${props.detail ?? ''}`} enterDelay={motion.delay.innerContent}>
              <Text numberOfLines={1} style={styles.title}>
                {props.headline}
              </Text>
              {props.detail ? (
                <Text numberOfLines={2} style={styles.detail}>
                  {props.detail}
                </Text>
              ) : null}
            </Crossfade>
          </View>
          <Icon name="chevron-right" size={14} color={colors.text.tertiary} />
        </>
      );
    case 'care':
      return (
        <>
          <View style={styles.cardHeader}>
            <IconBadge icon="sprout" size={28} glyph={18} color={colors.brand.olive} />
            <Text style={styles.caption}>Care</Text>
          </View>
          <AnimatedNumber value={props.streakDays} suffix={props.streakDays === 1 ? ' day' : ' days'} style={styles.title} />
          {props.detail ? <Text style={styles.detail}>{props.detail}</Text> : null}
        </>
      );
    case 'insight':
      return (
        <>
          <View style={styles.cardHeader}>
            <IconBadge icon="sparkle" size={28} glyph={14} tint={colors.data.lightTint} color={colors.brand.olive} />
            <Text style={styles.caption}>Insight</Text>
            {props.newCount ? (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>{`${props.newCount} new`}</Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={2} style={styles.title}>
            {props.title}
          </Text>
          {props.detail ? <Text style={styles.detail}>{props.detail}</Text> : null}
        </>
      );
  }
}

function useStreakBump(streak: number | null) {
  const reduced = useReduceMotion();
  const previous = useRef(streak);
  const scale = useSharedValue(1);
  useEffect(() => {
    const before = previous.current;
    previous.current = streak;
    if (streak === null || before === null || streak <= before || reduced) return;
    const half = { duration: motion.duration.moderate / 2, easing: ease.out };
    scale.value = withSequence(withTiming(1.04, half), withTiming(1, half));
  }, [streak, reduced, scale]);
  return useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
}

const styles = StyleSheet.create({
  compactWrap: { alignSelf: 'flex-start' },
  collapsedWrap: {},
  surface: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    boxShadow: boxShadow(elevation.floating),
  },
  hovered: { boxShadow: boxShadow(elevation.cardHover) },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: agentRadius.pill,
  },
  pillWithBadge: { paddingLeft: 6, paddingRight: 14, paddingVertical: 6 },
  card: { borderRadius: agentRadius.widget },
  moodCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  stackCard: { gap: 6, padding: 14 },
  moodText: { flex: 1, minWidth: 0, minHeight: 46, justifyContent: 'center' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  caption: { ...typography.iosFootnoteEmphasized, color: colors.text.secondary },
  compactLabel: { ...typography.iosFootnoteEmphasized, color: colors.text.primary },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  detail: { ...typography.iosFootnote, color: colors.text.secondary },
  newBadge: { marginLeft: 'auto', paddingHorizontal: 8, paddingVertical: 2, borderRadius: agentRadius.pill, backgroundColor: colors.brand.sageTint },
  newBadgeText: { ...typography.iosCaption1Emphasized, color: colors.brand.olive },
});
