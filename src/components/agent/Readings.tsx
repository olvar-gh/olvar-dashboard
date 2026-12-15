import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { agentRadius, colors, typography } from '@/theme';

import { IconBadge, metricStyle, type Metric } from './shared';

export type RangeMeterValue = {
  min: number;
  max: number;
  low: number;
  high: number;
  value: number | null;
};

export function meterPosition(n: number, { min, max }: Pick<RangeMeterValue, 'min' | 'max'>): number {
  if (!(max > min)) return 0;
  return Math.min(1, Math.max(0, (n - min) / (max - min)));
}

export type RangeMeterProps = RangeMeterValue & {
  color: string;
  width?: number;
  style?: StyleProp<ViewStyle>;
};

export function RangeMeter({ min, max, low, high, value, color, width = 84, style }: RangeMeterProps) {
  const a = meterPosition(low, { min, max });
  const b = meterPosition(high, { min, max });
  const dot = 8;
  return (
    <View aria-hidden style={[styles.track, { width }, style]}>
      <View style={[styles.band, { left: a * width, width: Math.max(2, (b - a) * width) }]} />
      {value === null ? null : (
        <View
          testID="range-meter-dot"
          style={[styles.dot, { left: meterPosition(value, { min, max }) * (width - dot), backgroundColor: color }]}
        />
      )}
    </View>
  );
}

export type ReadingRowProps = {
  metric: Metric;
  label: string;
  value: string;
  detail?: string;
  meter?: RangeMeterValue | null;
  offline?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ReadingRow({ metric, label, value, detail, meter, offline = false, style, testID }: ReadingRowProps) {
  const m = metricStyle[metric];
  const spoken = [label, value, detail, offline ? 'last known value' : null].filter(Boolean).join(', ');
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={spoken} style={[styles.row, style]}>
      <IconBadge
        icon={m.icon}
        size={36}
        glyph={18}
        tint={offline ? colors.bg.sidebar : m.tint}
        color={offline ? colors.text.tertiary : colors.text.primary}
      />
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, offline && styles.offlineText]}>{value}</Text>
      </View>
      {meter || detail ? (
        <View style={styles.detail}>
          {meter ? <RangeMeter {...meter} color={offline ? colors.text.tertiary : m.color} /> : null}
          {detail ? <Text style={styles.number}>{detail}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

export type ReadingChartCardProps = {
  metric: Metric;
  label: string;
  headline: string;
  footnote?: string;
  children?: ReactNode;
  chartSummary?: string;
  offline?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ReadingChartCard({ metric, label, headline, footnote, children, chartSummary, offline = false, style, testID }: ReadingChartCardProps) {
  const m = metricStyle[metric];
  return (
    <View testID={testID} style={[styles.card, style]}>
      <View style={styles.row}>
        <IconBadge
          icon={m.icon}
          size={36}
          glyph={18}
          tint={offline ? colors.bg.sidebar : m.tint}
          color={offline ? colors.text.tertiary : colors.text.primary}
        />
        <View style={styles.text}>
          <Text style={styles.label}>{label}</Text>
          <Text accessibilityRole="header" style={[styles.value, offline && styles.offlineText]}>
            {headline}
          </Text>
        </View>
      </View>
      {children ? (
        <View accessible={!!chartSummary} accessibilityRole="image" accessibilityLabel={chartSummary} style={styles.chart}>
          {children}
        </View>
      ) : null}
      {footnote ? <Text style={styles.label}>{footnote}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border.subtle, justifyContent: 'center' },
  band: { position: 'absolute', top: 2, height: 4, borderRadius: 2, backgroundColor: '#c7cabf' },
  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.surface.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0 },
  label: { ...typography.iosFootnote, color: colors.text.secondary },
  value: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
  offlineText: { color: colors.text.secondary },
  detail: { alignItems: 'flex-end', gap: 6 },
  number: { ...typography.iosCaption1, color: colors.text.secondary, textAlign: 'right' },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: agentRadius.readingCard,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  chart: { minHeight: 106 },
});
