import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { PageScroll } from '@/components/shell';
import { Button, confirmAlert, Field, IosListRow, ListSection, NavBar, SelectField, SkeletonCard } from '@/components/ui';
import { useSignOutWithPush } from '@/features/notifications/usePushRegistration';
import { useAgentPlant } from '@/features/shell';
import { colors, iosColors, typography } from '@/theme';

import { useSaving } from '../drafts';
import { useAccountForm } from '../hooks';
import { timeZoneLabel } from '../model';
import { useBackIfFocused } from './useBackIfFocused';

export function AccountScreen() {
  const router = useRouter();
  const back = useBackIfFocused();
  const a = useAccountForm();
  const { name } = useAgentPlant();
  const signOut = useSignOutWithPush();
  const [signingOut, track] = useSaving('signout');
  const [changingPassword] = useSaving('password');
  const onSignOut = async () => {
    const ok = await confirmAlert({
      title: 'Sign out?',
      message: 'You can sign in again with your email and password.',
      confirmLabel: 'Sign Out',
      destructive: true,
    });
    if (ok) await track(() => signOut.mutateAsync()).catch(() => {});
  };
  const onSave = async () => {
    if (await a.save()) back();
  };
  return (
    <PageScroll testID="account-screen" keyboardDismissMode="interactive" contentContainerStyle={styles.page}>
      <NavBar title="Edit Profile" />
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(a.name || a.email).slice(0, 1).toUpperCase()}</Text>
      </View>
      {a.plantPending ? (
        <SkeletonCard lines={3} testID="account-loading" />
      ) : (
        <>
          <ListSection header="Profile" footer={a.errors.name ?? a.saveError ?? a.plantError ?? undefined}>
            <Field label="Name" value={a.name} onChangeText={a.setName} editable={!a.saving} error={!!a.errors.name} textContentType="name" testID="account-name" />
            <Field label="Email" value={a.email} editable={false} separator testID="account-email" />
            <SelectField
              label="Time Zone"
              value={a.timeZone ? timeZoneLabel(a.timeZone) : undefined}
              placeholder="Choose"
              onPress={() => router.push('/settings/timezone')}
              separator
              testID="account-timezone"
            />
          </ListSection>
          <ListSection header="Security" footer={`Your name appears in chat with ${name}.`}>
            <IosListRow
              label="Change Password"
              icon="lock"
              iconTint={colors.text.secondary}
              accessory="chevron"
              onPress={() => router.push('/settings/password')}
              testID="account-password"
            />
          </ListSection>
          <Button size="large" label="Save" onPress={() => void onSave()} disabled={!a.dirty} loading={a.saving} style={styles.save} testID="account-save" />
        </>
      )}
      <Button
        variant="destructive"
        size="large"
        label="Sign Out"
        onPress={() => void onSignOut()}
        loading={signingOut || signOut.isPending}
        disabled={changingPassword}
        style={styles.signOut}
        testID="sign-out"
      />
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8 },
  avatar: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.brand.olive,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  avatarText: { ...typography.iosTitle1, color: iosColors.groupedBackgroundSecondary },
  save: { marginTop: 16 },
  signOut: { marginTop: 24 },
});
