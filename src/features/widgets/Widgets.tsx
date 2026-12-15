import { useRef, type ComponentRef } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { FloatingWidget, PlainButton, type FloatingWidgetProps, type WidgetForm } from '@/components/agent';
import { SkeletonBlock, SkeletonSwitch } from '@/components/motion';
import { useCareOverview, useInsights, useMood } from '@/data';
import { usePanel } from '@/features/shell';
import { agentLayout, agentRadius, useBreakpoint } from '@/theme';

import { careDetail, insightToOpen, showPhoneCards } from './model';
import { PhonePill } from './PhonePill';
import { useWidgetTransition } from './useWidgetTransition';

export type WidgetPillsProps = { style?: StyleProp<ViewStyle> };
export type WidgetRailProps = { width: number };

function Widget({ data, pending, retry, insightId }: {
  data: FloatingWidgetProps;
  pending: boolean;
  retry?: () => void;
  insightId?: number;
}) {
  const panel = usePanel();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { kind, form } = data;
  const phone = useBreakpoint().tier === 'compact';
  const transition = useWidgetTransition(panel.current, kind);
  const compact = form === 'compact';
  const open = () => panel.open(kind, {
    anchor: transition.start(ref.current),
    params: insightId == null ? undefined : { insight: String(insightId) },
  });
  const rail = agentLayout.xl.rail;
  const height = compact ? agentLayout.iphone.widgetRow.height : kind === 'mood' ? rail.moodCardHeight : rail.cardHeight;
  const width = compact ? agentLayout.iphone.widgetRow.pillWidths[kind] : '100%';
  return (
    <SkeletonSwitch
      loading={pending}
      style={!compact && kind !== 'mood' && styles.half}
      skeleton={<SkeletonBlock width={width} height={height} radius={compact ? agentRadius.pill : agentRadius.widget} />}
    >
      {retry ? (
        <PlainButton label={`Retry ${kind}`} size="compact" onPress={() => retry()} />
      ) : (
        <Animated.View ref={ref} style={transition.style}>
          {phone && compact && data.kind !== 'mood' ? (
            <PhonePill {...data} onPress={open} testID={`widget-${kind}`} />
          ) : (
            <FloatingWidget
              {...data} style={[{ minHeight: height }, !compact && styles.stretch]} onPress={open} testID={`widget-${kind}`}
            />
          )}
        </Animated.View>
      )}
    </SkeletonSwitch>
  );
}

function Widgets({ width, style }: WidgetPillsProps & { width?: number }) {
  const mood = useMood();
  const care = useCareOverview();
  const insights = useInsights();
  const latest = insightToOpen(insights.data);
  const screen = useWindowDimensions();
  const cards = width != null || showPhoneCards(mood.data?.mood, screen.width, screen.height, screen.fontScale);
  const form: WidgetForm = cards ? 'collapsed' : 'compact';
  const feeling = (
    <Widget
      data={{
        kind: 'mood', form, mood: mood.data?.mood ?? 'no_data',
        headline: mood.data?.headline ?? '', detail: mood.data?.detail,
      }}
      pending={mood.isPending}
      retry={mood.isError && !mood.data ? mood.refetch : undefined}
    />
  );
  const pair = (
    <>
      <Widget
        data={{
          kind: 'care', form, streakDays: care.data?.streak_days ?? 0,
          detail: care.data && careDetail(care.data),
        }}
        pending={care.isPending}
        retry={care.isError && !care.data ? care.refetch : undefined}
      />
      <Widget
        data={{ kind: 'insight', form, title: latest?.title ?? 'No insights yet', newCount: insights.unreadCount }}
        pending={insights.isPending}
        retry={insights.isError && !insights.data ? insights.refetch : undefined}
        insightId={latest?.id}
      />
    </>
  );
  if (cards) {
    return (
      <View style={[styles.cards, width != null && { width }, style]} testID={width ? 'widget-rail' : 'widget-pills'}>
        {feeling}
        <View style={styles.row}>{pair}</View>
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={[styles.pills, screen.width < 768 && styles.phone]}
      keyboardShouldPersistTaps="handled"
      testID="widget-pills"
    >
      {feeling}
      {pair}
    </ScrollView>
  );
}

export function WidgetPills({ style }: WidgetPillsProps) {
  return <Widgets style={style} />;
}

export function WidgetRail({ width }: WidgetRailProps) {
  return <Widgets width={width} />;
}

const styles = StyleSheet.create({
  pills: { flexGrow: 1, justifyContent: 'center', gap: 8, paddingVertical: 4 },
  phone: { justifyContent: 'flex-start' },
  cards: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1, minWidth: 0 },
  stretch: Platform.OS === 'web' ? { display: 'grid' as ViewStyle['display'], alignContent: 'stretch' } : {},
});
