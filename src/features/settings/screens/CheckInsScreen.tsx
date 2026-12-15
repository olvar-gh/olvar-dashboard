import { StyleSheet } from 'react-native';

import { ListRow, ListSection } from '@/components/agent';
import { PageScroll } from '@/components/shell';
import { ErrorState, NavBar, SkeletonCard } from '@/components/ui';
import { useAgentPlant } from '@/features/shell';
import { colors } from '@/theme';

import { CHECK_IN_OPTIONS, clockOf, quietHoursOn } from '../agentSettings';
import { TimeField } from '../components/TimeField';
import { checkInsCopy } from '../copy';
import { useAgentSettingsForm } from '../useAgentSettingsForm';

export function CheckInsScreen() {
  const f = useAgentSettingsForm();
  const { name, plant } = useAgentPlant();
  const timeZone = plant?.timezone ?? 'UTC';
  const copy = checkInsCopy(name);
  const s = f.settings;
  const on = s ? quietHoursOn(s) : false;
  return (
    <PageScroll testID="check-ins-screen" contentContainerStyle={styles.page}>
      <NavBar title="Check-ins and quiet hours" />
      {f.isPending ? (
        <SkeletonCard lines={3} testID="check-ins-loading" />
      ) : !s ? (
        <ErrorState title="Check-ins" onRetry={f.retry} retrying={f.retrying} testID="check-ins-error" />
      ) : (
        <>
          <ListSection header={copy.modeHeader} footer={copy.modeFooter}>
            {CHECK_IN_OPTIONS.map((option, i) => (
              <ListRow
                key={option.mode}
                label={option.label}
                accessory="check"
                checked={s.check_in_mode === option.mode}
                onPress={() => void f.setMode(option.mode)}
                separator={i > 0}
                testID={`check-in-${option.mode}`}
              />
            ))}
          </ListSection>
          <ListSection header="Quiet hours" footer={f.error ?? copy.quietFooter} testID="quiet-hours-section">
            <ListRow
              label="Quiet hours"
              icon="moon"
              iconTint={colors.brand.olive}
              accessory="toggle"
              on={on}
              onToggle={(next) => void f.setQuietHours(next)}
              testID="quiet-hours"
            />
            {on ? (
              <>
                <ListRow
                  label="From"
                  icon="clock"
                  iconTint={colors.brand.sage}
                  separator
                  trailing={<TimeField label="From" timeZone={timeZone} value={clockOf(s.quiet_start)} onChange={(c) => void f.setQuietTime('from', c)} testID="quiet-from" />}
                />
                <ListRow
                  label="Until"
                  icon="clock"
                  iconTint={colors.brand.sage}
                  separator
                  trailing={<TimeField label="Until" timeZone={timeZone} value={clockOf(s.quiet_end)} onChange={(c) => void f.setQuietTime('until', c)} testID="quiet-until" />}
                />
              </>
            ) : null}
          </ListSection>
        </>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8 },
});
