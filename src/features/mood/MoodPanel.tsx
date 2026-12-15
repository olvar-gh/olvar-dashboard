import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  EmptyState, IconBadge, ListRow, ListSection, PlainButton, PlantAvatar, PrimaryButton, ReadingRow,
} from '@/components/agent';
import { Crossfade, SkeletonBlock, SkeletonSwitch } from '@/components/motion';
import { useDevice, useLatest, useMood, useNow, usePlant, usePlantStatus, useThresholds, type PlantMood } from '@/data';
import { isCalibrated } from '@/domain/calibration';
import { formatShortDate, formatTime } from '@/domain/format';
import { localDate } from '@/domain/time';
import { PanelLayout, usePanel, type PanelProps } from '@/features/shell';
import { agentRadius, boxShadow, colors, elevation, motion, typography } from '@/theme';

import { moodSubtitle, readingModels, type MoodReading } from './model';
import { WeekReadings } from './WeekReadings';

function ReadingCard({ mood, readings }: { mood: PlantMood; readings: MoodReading[] }) {
  return (
    <View style={styles.card} testID="mood-card">
      <View style={styles.header}>
        <PlantAvatar size={56} mood={mood.mood} testID="mood-avatar" />
        <Crossfade style={styles.text} contentKey={mood.headline} enterDelay={motion.delay.innerContent}>
          <Text accessibilityRole="header" style={styles.title}>{mood.headline}</Text>
          <Text style={styles.detail}>{mood.detail}</Text>
        </Crossfade>
      </View>
      <View style={styles.divider} />
      {readings.map(({ metric, label, words, detail, meter }) => (
        <ReadingRow
          key={metric} metric={metric} label={label} value={words}
          detail={detail} meter={meter} testID={`reading-${metric}`}
        />
      ))}
    </View>
  );
}

function OfflineNotice({ notice, last, desktop }: { notice: string; last: string; desktop: boolean }) {
  const [help, setHelp] = useState(false);
  return (
    <View style={styles.section}>
      <View style={desktop ? styles.offlineBar : styles.section}>
        {desktop ? (
          <View style={styles.notice}>
            <IconBadge icon="leaf" size={18} glyph={14} color={colors.brand.olive} />
            <Text style={[styles.noticeText, styles.text]}>{notice}. Check that it’s in the pot and within Wi-Fi range.</Text>
          </View>
        ) : (
          <ListSection>
            <ListRow icon="offline" iconTint={colors.status.alert} label="Soil sensor" value="Offline" />
            <ListRow icon="clock" label="Last reading" value={last} separator />
          </ListSection>
        )}
        <PrimaryButton
          label={help ? 'Hide reconnect help' : 'Reconnect sensor'}
          size={desktop ? 'compact' : 'regular'}
          onPress={() => setHelp(!help)}
          testID="reconnect-sensor"
        />
      </View>
      {help ? (
        <Text accessibilityLiveRegion="polite" style={styles.help}>
          Check that the soil sensor and gateway have power and are connected to Wi-Fi. Move the sensor closer to your router if needed. Readings will resume here automatically when the connection returns.
        </Text>
      ) : null}
    </View>
  );
}

export function MoodPanel({ onClose, presentation }: PanelProps) {
  const panel = usePanel();
  const plant = usePlant();
  const device = useDevice();
  const mood = useMood();
  const status = usePlantStatus();
  const latest = useLatest();
  const thresholds = useThresholds();
  const now = useNow(30_000);
  const zone = plant.data?.timezone ?? 'UTC';
  const desktop = presentation === 'drawer';
  const offline = mood.data?.mood === 'offline' || !!status.display?.offline;
  const recordedAt = latest.data?.recorded_at ?? mood.data?.based_on_reading_at ?? null;
  const subtitle = mood.data && moodSubtitle(mood.data, recordedAt, now, zone, status.display?.offlineSince);
  const offlineMood = mood.data?.mood === 'offline' ? mood.data : undefined;
  const unpaired = device.data === null;
  const noData = unpaired || mood.data?.mood === 'no_data';
  const required = noData ? [plant, device, mood] : [plant, device, mood, latest, status, thresholds];
  const failures = required.filter((query) => query.isError && query.data === undefined);
  const pending = !failures.length && required.some((query) => query.isPending);
  const calibrated = isCalibrated(device.data);
  const readings = latest.data && readingModels(latest.data, status.data ?? null, thresholds.data, calibrated, offline);
  const date = recordedAt && localDate(zone, recordedAt) === localDate(zone, now) ? 'Today' : recordedAt && formatShortDate(recordedAt, zone);

  return (
    <PanelLayout
      title={offlineMood?.headline ?? 'How I feel'}
      subtitle={offline && desktop ? offlineMood?.detail : subtitle}
      onClose={onClose} presentation={presentation} testID="mood-panel"
    >
      <SkeletonSwitch loading={pending} skeleton={<SkeletonBlock height={317} radius={agentRadius.widget} />}>
        {failures.length ? (
          <EmptyState title="Couldn’t load my readings">
            <PlainButton label="Try again" onPress={() => failures.forEach((query) => void query.refetch())} />
          </EmptyState>
        ) : noData || !readings || !recordedAt || !mood.data ? (
          <EmptyState
            title={mood.data?.headline ?? 'Waiting for my sensor'}
            body={mood.data?.detail}
            hero={<PlantAvatar size={80} mood="no_data" />}
          >
            {unpaired ? <PrimaryButton label="Pair sensor" onPress={() => panel.open('pairing')} /> : null}
          </EmptyState>
        ) : (
          <View style={styles.content}>
            {offline ? (
              <OfflineNotice notice={subtitle ?? 'Sensor offline'} last={`${date}, ${formatTime(recordedAt, zone)}`} desktop={desktop} />
            ) : (
              <View style={styles.section}>
                {desktop ? <Text accessibilityRole="header" style={styles.sectionTitle}>Right now and the last 7 days</Text> : null}
                <ReadingCard mood={mood.data} readings={readings} />
              </View>
            )}
            <WeekReadings
              readings={readings} recordedAt={recordedAt} now={now} zone={zone}
              calibrated={calibrated} offline={offline} desktop={desktop}
            />
          </View>
        )}
      </SkeletonSwitch>
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  content: { gap: 24 },
  section: { gap: 8 },
  sectionTitle: { ...typography.iosFootnoteEmphasized, color: colors.text.secondary },
  card: {
    padding: 18, gap: 14, backgroundColor: colors.surface.card, borderWidth: 1,
    borderColor: colors.border.subtle, borderRadius: agentRadius.widget, boxShadow: boxShadow(elevation.floating),
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  detail: { ...typography.iosFootnote, color: colors.text.secondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border.subtle },
  offlineBar: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  notice: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10,
    borderRadius: 10, backgroundColor: colors.brand.sageTint,
  },
  noticeText: { ...typography.iosFootnote, color: colors.brand.olive },
  help: { ...typography.iosSubheadline, color: colors.text.secondary, paddingVertical: 8 },
});
