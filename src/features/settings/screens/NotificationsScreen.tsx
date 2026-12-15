import { StyleSheet } from 'react-native';

import { ListRow, ListSection } from '@/components/agent';
import { PageScroll } from '@/components/shell';
import { ErrorState, NavBar, SkeletonCard } from '@/components/ui';
import { useAgentPlant } from '@/features/shell';
import { colors } from '@/theme';

import { EMAIL_SUMMARY, iosPermissionFooter, NOTIFY_OPTIONS } from '../agentSettings';
import { notificationsCopy } from '../copy';
import { useAgentSettingsForm } from '../useAgentSettingsForm';
import { useNotificationPermission } from '../useNotificationPermission';

export function NotificationsScreen() {
  const f = useAgentSettingsForm();
  const permission = useNotificationPermission();
  const { name } = useAgentPlant();
  const copy = notificationsCopy(name);
  const s = f.settings;

  const onAllow = async (next: boolean) => {
    if (next && permission.state === 'undetermined') {
      await permission.request();
      return;
    }
    permission.openSystemSettings();
  };

  return (
    <PageScroll testID="notifications-screen" contentContainerStyle={styles.page}>
      <NavBar title="Notifications" />
      {f.isPending ? (
        <SkeletonCard lines={3} testID="notifications-loading" />
      ) : !s ? (
        <ErrorState title="Notifications" onRetry={f.retry} retrying={f.retrying} testID="notifications-error" />
      ) : (
        <>
          <ListSection header={copy.reachHeader} footer={iosPermissionFooter(permission.state)}>
            <ListRow
              label="Allow notifications"
              icon="bell"
              iconTint={colors.status.alert}
              accessory="toggle"
              on={permission.state === 'granted'}
              onToggle={(next) => void onAllow(next)}
              disabled={permission.state === 'unsupported'}
              testID="notifications-allow"
            />
            <ListRow
              label="Show on lock screen"
              icon="lock"
              iconTint={colors.text.secondary}
              accessory="toggle"
              on={s.show_on_lock_screen}
              onToggle={(next) => void f.setLockScreen(next)}
              separator
              testID="notifications-lock-screen"
            />
          </ListSection>
          <ListSection header={copy.sendsHeader} footer={f.error ?? undefined}>
            {NOTIFY_OPTIONS.map((option, i) => (
              <ListRow
                key={option.key}
                label={option.label}
                subtitle={option.key === 'notify_care' ? option.detail : undefined}
                icon={option.icon}
                iconTint={option.iosTint}
                accessory="toggle"
                on={s[option.key]}
                onToggle={(next) => void f.setNotify(option.key, next)}
                separator={i > 0}
                testID={`notify-${option.key}`}
              />
            ))}
            <ListRow
              label={EMAIL_SUMMARY.label}
              subtitle={EMAIL_SUMMARY.detail}
              value={EMAIL_SUMMARY.status}
              icon="mail"
              iconTint={colors.text.tertiary}
              disabled
              separator
              testID="notify-email-summary"
            />
          </ListSection>
        </>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8 },
});
