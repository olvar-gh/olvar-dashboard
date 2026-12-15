import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ListRow, ListSection } from '@/components/agent';
import { hrefs, PageScroll } from '@/components/shell';
import { ErrorState, NavBar, OfflineBanner, SkeletonCard } from '@/components/ui';
import { useAgentSettings, usePlant } from '@/data';
import { useAgentPlant } from '@/features/shell';
import { colors } from '@/theme';

import { checkInLabel, permissionLabel, quietHoursLabel } from '../agentSettings';
import { useDeviceRows } from '../hooks';
import { careTargetsValue, plantKind } from '../model';
import { useNotificationPermission } from '../useNotificationPermission';

export function SettingsHome() {
  const router = useRouter();
  const plant = usePlant();
  const settings = useAgentSettings();
  const d = useDeviceRows();
  const permission = useNotificationPermission();
  const { name } = useAgentPlant();
  const p = plant.data;
  const s = settings.data;
  const node = d.rows.find((r) => r.key === 'node');
  const soil = d.rows.find((r) => r.key === 'soil');
  const pending = '…';

  return (
    <PageScroll testID="settings-home" contentContainerStyle={styles.page}>
      <NavBar title="Settings" />
      <ListSection>
        <ListRow
          label="Account"
          subtitle="Email, password and sign out"
          icon="person"
          iconTint={colors.brand.olive}
          accessory="chevron"
          onPress={() => router.push(hrefs.account)}
          testID="settings-account"
        />
      </ListSection>

      {plant.isPending ? (
        <SkeletonCard lines={2} testID="settings-loading" />
      ) : plant.error || !p ? (
        <ErrorState title="Settings" onRetry={() => void plant.refetch()} retrying={plant.isFetching} testID="settings-error" />
      ) : (
        <ListSection header={name}>
          <ListRow
            label="Plant profile"
            icon="leaf"
            iconTint={colors.brand.sage}
            value={plantKind(p.profile)}
            accessory="chevron"
            onPress={() => router.push('/settings/plant')}
            testID="settings-plant"
          />
          <ListRow
            label="Care targets"
            icon="target"
            iconTint={colors.brand.sage}
            value={careTargetsValue(p)}
            accessory="chevron"
            separator
            onPress={() => router.push('/settings/care-targets')}
            testID="settings-care-targets"
          />
        </ListSection>
      )}

      <ListSection header="Sensor">
        {d.isPending ? (
          <ListRow label="Loading devices…" />
        ) : d.error ? (
          <ListRow label="Couldn’t load devices" value="Retry" accessory="chevron" onPress={d.refetch} testID="settings-devices-error" />
        ) : (
          <>
            <ListRow
              label="Soil sensor"
              icon="wifi"
              iconTint={colors.data.humidity}
              value={node?.short.value}
              accessory="chevron"
              onPress={() => router.push(hrefs.devices)}
              testID="settings-device-node"
            />
            <ListRow
              label="Soil calibration"
              icon="sliders"
              iconTint={colors.data.water}
              value={soil?.short.value}
              accessory="chevron"
              separator
              onPress={() => router.push(hrefs.calibrate)}
              testID="settings-calibrate"
            />
          </>
        )}
      </ListSection>
      {d.offline ? <OfflineBanner since={d.offlineSince} testID="settings-offline" /> : null}

      <ListSection header={`How ${name} talks`}>
        <ListRow
          label="Check-ins"
          icon="chat"
          iconTint={colors.brand.sage}
          value={s ? checkInLabel(s.check_in_mode) : pending}
          accessory="chevron"
          onPress={() => router.push(hrefs.checkIns)}
          testID="settings-check-ins"
        />
        <ListRow
          label="Quiet hours"
          icon="moon"
          iconTint={colors.brand.olive}
          value={s ? quietHoursLabel(s) : pending}
          accessory="chevron"
          separator
          onPress={() => router.push(hrefs.checkIns)}
          testID="settings-quiet-hours"
        />
      </ListSection>

      <ListSection header="Notifications">
        <ListRow
          label="Notifications"
          icon="bell"
          iconTint={colors.status.alert}
          value={permissionLabel(permission.state)}
          accessory="chevron"
          onPress={() => router.push(hrefs.notifications)}
          testID="settings-notifications"
        />
      </ListSection>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8 },
});
