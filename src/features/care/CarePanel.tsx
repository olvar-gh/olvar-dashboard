import { Platform, ScrollView, StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  careIcon, CareListRow, EmptyState, IconBadge, IconButton, ListRow, ListSection, PlainButton,
  PlantAvatar, WeekStrip,
} from '@/components/agent';
import { AnimatedNumber, SkeletonBlock, SkeletonSwitch } from '@/components/motion';
import { useCareEvents, useCareOverview, type CareKind, type CareOverview } from '@/data';
import { formatCareKinds } from '@/domain/care';
import { formatLocalDate, formatTime } from '@/domain/format';
import { localDate } from '@/domain/time';
import { PANEL_TITLE_ID, useAgentPlant, type PanelProps } from '@/features/shell';
import { agentRadius, boxShadow, colors, elevation, typography } from '@/theme';

import { dayLabel, eventDetails, groupByDay, lastCare, nextWater, weekDays } from './model';

const focusableTitle = Platform.OS === 'web' ? { tabIndex: -1 } as TextProps : {};
const titleFocus = Platform.OS === 'web' ? { outlineStyle: 'none' } as unknown as TextStyle : undefined;

export function CarePanel({ onClose, presentation }: PanelProps) {
  const desktop = presentation === 'drawer';
  const { name, moodKey, status } = useAgentPlant();
  const { bottom } = useSafeAreaInsets();
  const overview = useCareOverview();
  const history = useCareEvents();
  const care = overview.data;
  const loading = !care && overview.isPending;
  return (
    <View testID="care-panel" style={styles.panel}>
      <View style={[styles.header, desktop ? styles.desktopHeader : styles.phoneHeader]}>
        <PlantAvatar size={56} mood={moodKey} accessibilityLabel={`${name}, ${status || moodKey}`} />
        <View style={styles.titles}>
          <Text {...focusableTitle} nativeID={PANEL_TITLE_ID} accessibilityRole="header" style={[styles.title, titleFocus]}>My care</Text>
          <Text style={styles.caption}>Everything you have done for me</Text>
        </View>
        <IconButton icon="close" accessibilityLabel="Close" onPress={onClose} testID="care-panel-close" />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: desktop ? 32 : 16, paddingTop: 16, paddingBottom: bottom + 32 }}>
        <SkeletonSwitch loading={loading} skeleton={<SkeletonBlock height={290} radius={agentRadius.card} />}>
          {care ? (
            <View style={desktop ? styles.columns : styles.stack}>
              <View style={[styles.stack, desktop && styles.column]}>
                <Summary care={care} />
                <Upcoming care={care} />
              </View>
              <View style={[styles.stack, desktop && styles.column]} accessibilityLabel="History">
                {!desktop ? <Text accessibilityRole="header" style={styles.historyTitle}>History</Text> : null}
                <SkeletonSwitch loading={history.isPending} skeleton={<SkeletonBlock height={140} />}>
                  <History history={history} care={care} />
                </SkeletonSwitch>
              </View>
            </View>
          ) : (
            <EmptyState title="Couldn’t load my care">
              <PlainButton label="Try again" onPress={() => void overview.refetch()} />
            </EmptyState>
          )}
        </SkeletonSwitch>
      </ScrollView>
    </View>
  );
}

function Summary({ care }: { care: CareOverview }) {
  const since = care.streak_since;
  return (
    <View style={styles.summary}>
      <View style={styles.header}>
        <IconBadge icon="sprout" size={44} glyph={22} color={colors.brand.olive} />
        <View style={styles.titles}>
          <AnimatedNumber
            value={care.streak_days}
            suffix="-day care streak"
            style={styles.title}
            containerStyle={styles.streak}
            testID="care-streak"
          />
          <Text style={styles.caption}>
            {since
              ? `You have looked after me every day since ${formatLocalDate(since, since.slice(0, 4) !== care.today.slice(0, 4))}.`
              : 'Check in on me to start a care streak.'}
          </Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.week}>
        <WeekStrip days={weekDays(care.week)} style={styles.week} />
      </ScrollView>
      <View style={styles.details}>
        <CareListRow icon="water" caption="Next" title={nextWater(care)} />
        <CareListRow icon="check" caption="Last" title={lastCare(care)} />
      </View>
    </View>
  );
}

const tints: Record<CareKind, string> = {
  watered: colors.data.water,
  misted: colors.data.humidity,
  moved: colors.brand.sage,
  fertilised: colors.data.light,
  repotted: colors.brand.olive,
};

function CareRow({ kind, label, detail, when, separator }: {
  kind: CareKind; label: string; detail: string; when: string; separator: boolean;
}) {
  const web = Platform.OS === 'web';
  return (
    <ListRow
      label={label}
      icon={careIcon[kind]}
      iconTint={web ? undefined : tints[kind]}
      subtitle={web ? `${when}. ${detail}` : detail}
      value={web ? undefined : when}
      separator={separator}
    />
  );
}

function Upcoming({ care }: { care: CareOverview }) {
  return (
    <ListSection header="Coming up">
      {care.upcoming.length === 0 ? <ListRow label="Nothing coming up yet" /> : null}
      {care.upcoming.map((item, index) => {
        const date = localDate(care.timezone, item.due_at);
        const day = date === care.today ? 'Today' : dayLabel(date, care.today);
        return (
          <CareRow
            key={item.kind}
            kind={item.kind}
            label={item.title}
            detail={item.hint}
            when={item.kind === 'watered' && date > care.today ? `Around ${day}` : day}
            separator={index > 0}
          />
        );
      })}
    </ListSection>
  );
}

function History({ history, care }: { history: ReturnType<typeof useCareEvents>; care: CareOverview }) {
  const { events, pending, hasNextPage, isFetchingNextPage, isError, fetchNextPage, refetch } = history;
  const groups = groupByDay(events ?? [], care.timezone);
  return (
    <View style={styles.stack}>
      {pending.map(input => (
        <CareListRow key={input.idempotency_key} kind={input.kinds[0]} title={formatCareKinds(input.kinds)} subtitle="Saving" />
      ))}
      {!groups.length && !pending.length && !isError ? (
        <EmptyState icon="history" title="No care logged yet" body="Your first care entry will appear here." />
      ) : null}
      {groups.map(({ date, rows }) => (
        <ListSection header={dayLabel(date, care.today)} key={date} testID={`care-history-${date}`}>
          {rows.map((event, index) => (
            <CareRow
              key={event.id}
              kind={event.kind}
              label={formatCareKinds([event.kind])}
              detail={eventDetails(event)}
              when={formatTime(event.occurred_at, care.timezone)}
              separator={index > 0}
            />
          ))}
        </ListSection>
      ))}
      {isError ? <Text accessibilityRole="alert" style={styles.caption}>Couldn’t load care history.</Text> : null}
      {hasNextPage || isError ? (
        <PlainButton
          label={isError ? 'Try again' : 'Show earlier care'}
          loading={isFetchingNextPage}
          onPress={() => hasNextPage ? void fetchNextPage() : void refetch()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, minHeight: 0, backgroundColor: Platform.OS === 'web' ? colors.bg.canvas : colors.surface.card },
  desktopHeader: { paddingHorizontal: 32, paddingTop: 32, paddingBottom: 8 },
  phoneHeader: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titles: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary, flexShrink: 1 },
  historyTitle: { ...typography.iosSubheadlineEmphasized, color: colors.text.secondary, paddingLeft: 16, marginBottom: -16 },
  caption: { ...typography.iosFootnote, color: colors.text.secondary },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  column: { flex: 1, minWidth: 0 },
  stack: { gap: 24 },
  summary: {
    padding: 18, gap: 14, borderRadius: agentRadius.card, borderWidth: 1, borderColor: colors.border.subtle,
    boxShadow: boxShadow(elevation.floating), backgroundColor: colors.surface.card,
  },
  streak: { flexWrap: 'wrap' },
  week: { flexGrow: 1 },
  details: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border.subtle, paddingTop: 8, marginBottom: -6 },
});
