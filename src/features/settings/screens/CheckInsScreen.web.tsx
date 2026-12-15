import { StyleSheet, Switch, View } from 'react-native';

import { Card, ErrorState, ListRow, Notice, SkeletonCard } from '@/components/ui';
import { useAgentPlant } from '@/features/shell';
import { colors } from '@/theme';

import { CHECK_IN_OPTIONS, clockOf, quietHoursOn, quietHoursSummary } from '../agentSettings';
import { TimeField } from '../components/TimeField';
import { checkInsCopy } from '../copy';
import { useAgentSettingsForm } from '../useAgentSettingsForm';
import { SettingsFrame } from '../web/SettingsFrame';

export function CheckInsScreen() {
  const f = useAgentSettingsForm();
  const { name, plant } = useAgentPlant();
  const timeZone = plant?.timezone ?? 'UTC';
  const copy = checkInsCopy(name);
  const s = f.settings;
  const on = s ? quietHoursOn(s) : false;
  return (
    <SettingsFrame active="check-ins">
      {f.isPending ? (
        <SkeletonCard minHeight={220} lines={3} testID="check-ins-loading" />
      ) : !s ? (
        <ErrorState title="Check-ins" onRetry={f.retry} retrying={f.retrying} testID="check-ins-error" />
      ) : (
        <>
          <Card title={copy.modeHeader} subtitle={copy.modeSubtitle} testID="check-ins-modes">
            <View accessibilityRole="radiogroup">
              {CHECK_IN_OPTIONS.map((option, i) => {
                const selected = s.check_in_mode === option.mode;
                return (
                  <ListRow
                    key={option.mode}
                    title={option.label}
                    subtitle={option.detail}
                    icon={option.icon}
                    status={selected ? { label: 'Selected', live: true } : undefined}
                    divider
                    wrap
                    onPress={() => void f.setMode(option.mode)}
                    testID={`check-in-${option.mode}`}
                  />
                );
              })}
            </View>
          </Card>
          <Card
            title="Quiet hours"
            subtitle={copy.quietSubtitle}
            testID="quiet-hours-card"
            actions={
              <Switch
                accessibilityLabel="Quiet hours"
                value={on}
                onValueChange={(next) => void f.setQuietHours(next)}
                trackColor={{ true: colors.brand.sage, false: colors.border.subtle }}
                thumbColor={colors.surface.card}
                testID="quiet-hours"
                {...({ activeThumbColor: colors.surface.card } as object)}
              />
            }
          >
            {on ? (
              <>
                <View style={styles.fields}>
                  <TimeField label="From" timeZone={timeZone} value={clockOf(s.quiet_start)} onChange={(c) => void f.setQuietTime('from', c)} testID="quiet-from" />
                  <TimeField label="Until" timeZone={timeZone} value={clockOf(s.quiet_end)} onChange={(c) => void f.setQuietTime('until', c)} testID="quiet-until" />
                </View>
                <Notice testID="quiet-summary">{quietHoursSummary(clockOf(s.quiet_start), clockOf(s.quiet_end))}</Notice>
              </>
            ) : (
              <Notice testID="quiet-off">{`Quiet hours are off. ${name} may message at any time of day.`}</Notice>
            )}
            {f.error ? (
              <Notice tone="warn" testID="check-ins-error-notice">
                {f.error}
              </Notice>
            ) : null}
          </Card>
        </>
      )}
    </SettingsFrame>
  );
}

const styles = StyleSheet.create({
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
