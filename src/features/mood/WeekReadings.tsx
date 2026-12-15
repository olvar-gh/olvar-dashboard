import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { metricStyle, PlainButton, ReadingChartCard } from '@/components/agent';
import { fromHourly } from '@/components/charts/sensor/model';
import { ReadingTrend } from '@/components/charts/sensor/ReadingTrend';
import { weeklyPlot, weekWindow } from '@/components/charts/sensor/week';
import { SkeletonBlock, SkeletonSwitch } from '@/components/motion';
import { useHourly } from '@/data';
import { agentRadius, colors, typography } from '@/theme';

import type { MoodReading } from './model';

type Props = {
  readings: MoodReading[];
  recordedAt: string;
  now: Date;
  zone: string;
  calibrated: boolean;
  desktop: boolean;
  offline: boolean;
};

export function WeekReadings({ readings, recordedAt, zone, now, calibrated, desktop, offline }: Props) {
  const hourly = useHourly(7);
  const data = hourly.data;
  const week = useMemo(() => weekWindow(new Date(Math.max(now.getTime(), Date.parse(recordedAt))), zone), [now, recordedAt, zone]);
  const metrics = useMemo(() =>
    data && fromHourly(data.rows, '7d', data.from, data.to, calibrated).metrics, [data, calibrated]);

  return (
    <View style={styles.section}>
      {offline || !desktop ? (
        <Text accessibilityRole="header" style={styles.sectionTitle}>{offline ? 'Last known' : 'Last 7 days'}</Text>
      ) : null}
      <SkeletonSwitch loading={hourly.isPending} skeleton={<SkeletonBlock height={220} radius={agentRadius.readingCard} />}>
        {hourly.isError && !metrics ? (
          <PlainButton label="Retry loading the last 7 days" onPress={() => void hourly.refetch()} />
        ) : (
          <View style={desktop ? styles.grid : styles.list}>
            {readings.map((reading, index) => {
              const { key, metric, title, headline, footnote, format } = reading;
              const palette = metricStyle[metric];
              const series = metrics?.[key].series ?? [];
              const plot = weeklyPlot(week, series, { t: recordedAt, v: reading.value }, reading.band);
              const range = plot && plot.min !== plot.max ? ` Readings from ${format(plot.min)} to ${format(plot.max)}.` : '';
              const summary = `${title} over the last 7 days.${range} ${footnote}`;
              return (
                <ReadingChartCard
                  key={key}
                  metric={metric}
                  label={title}
                  headline={headline}
                  footnote={footnote}
                  chartSummary={plot ? summary : `${title}, no readings in the last 7 days`}
                  offline={offline}
                  style={desktop && styles.half}
                  testID={`chart-${key}`}
                >
                  {plot ? (
                    <ReadingTrend
                      plot={plot} labels={week.labels} index={index}
                      color={offline ? colors.text.tertiary : palette.color}
                      tint={offline ? colors.bg.sidebar : palette.tint}
                    />
                  ) : (
                    <Text style={styles.caption}>No readings in the last 7 days</Text>
                  )}
                </ReadingChartCard>
              );
            })}
          </View>
        )}
      </SkeletonSwitch>
      <Text style={styles.caption}>
        I read my sensor every minute. The shaded band shows my ideal range. You can change it in Care targets.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  sectionTitle: { ...typography.iosFootnoteEmphasized, color: colors.text.secondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  half: { flexBasis: '48%', flexGrow: 1 },
  list: { gap: 12 },
  caption: { ...typography.iosFootnote, color: colors.text.secondary },
});
