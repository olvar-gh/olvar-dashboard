import { StyleSheet, Switch, View } from 'react-native';

import { Button, Card, ErrorState, ListRow, Notice, SkeletonCard } from '@/components/ui';
import { PushSetupNotice } from '@/features/notifications/PushSetupNotice';
import { useAgentPlant } from '@/features/shell';
import { colors } from '@/theme';

import { EMAIL_SUMMARY, NOTIFY_OPTIONS, webPermissionView } from '../agentSettings';
import { notificationsCopy } from '../copy';
import { useAgentSettingsForm } from '../useAgentSettingsForm';
import { useNotificationPermission } from '../useNotificationPermission';
import { SettingsFrame } from '../web/SettingsFrame';

const switchColors = {
  trackColor: { true: colors.brand.sage, false: colors.border.subtle },
  thumbColor: colors.surface.card,
  ...({ activeThumbColor: colors.surface.card } as object),
};

export function NotificationsScreen() {
  const f = useAgentSettingsForm();
  const permission = useNotificationPermission();
  const { name } = useAgentPlant();
  const copy = notificationsCopy(name);
  const view = webPermissionView(permission.state);
  const s = f.settings;
  return (
    <SettingsFrame active="notifications">
      <Card title={copy.browserTitle} subtitle={copy.browserSubtitle} testID="notifications-browser">
        <View style={styles.permission}>
          <Notice tone={view.tone} testID="notifications-permission">
            {view.notice}
          </Notice>
          {permission.state === 'unsupported' ? null : <PushSetupNotice />}
          {view.action ? (
            <Button
              label={view.action === 'retry' ? 'Try again' : 'Allow notifications'}
              onPress={() => void permission.request()}
              style={styles.button}
              testID="notifications-request"
            />
          ) : null}
        </View>
      </Card>
      {f.isPending ? (
        <SkeletonCard minHeight={260} lines={4} testID="notifications-loading" />
      ) : !s ? (
        <ErrorState title="Notifications" onRetry={f.retry} retrying={f.retrying} testID="notifications-error" />
      ) : (
        <Card title={copy.sendsHeader} subtitle={copy.sendsSubtitle} testID="notifications-types">
          <View>
            {NOTIFY_OPTIONS.map((option) => (
              <ListRow
                key={option.key}
                title={option.label}
                subtitle={option.detail}
                icon={option.icon}
                divider
                testID={`notify-${option.key}`}
                action={
                  <Switch
                    accessibilityLabel={option.label}
                    value={s[option.key]}
                    onValueChange={(next) => void f.setNotify(option.key, next)}
                    testID={`notify-${option.key}-switch`}
                    {...switchColors}
                  />
                }
              />
            ))}
            <ListRow
              title={EMAIL_SUMMARY.label}
              subtitle={EMAIL_SUMMARY.detail}
              icon="mail"
              status={{ label: EMAIL_SUMMARY.status, live: false }}
              divider
              testID="notify-email-summary"
            />
          </View>
          {f.error ? (
            <Notice tone="warn" testID="notifications-save-error">
              {f.error}
            </Notice>
          ) : null}
        </Card>
      )}
    </SettingsFrame>
  );
}

const styles = StyleSheet.create({
  permission: { gap: 12 },
  button: { alignSelf: 'flex-start' },
});
