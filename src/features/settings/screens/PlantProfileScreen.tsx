import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { PlantAvatar } from '@/components/agent';
import { PageScroll } from '@/components/shell';
import { Button, ErrorState, Field, ListSection, NavBar, SelectField, SkeletonCard } from '@/components/ui';

import { usePlantForm } from '../hooks';
import { addedDate, LOCATION_MAX, NICKNAME_MAX, plantKind, timeZoneLabel } from '../model';
import { useBackIfFocused } from './useBackIfFocused';

export function PlantProfileScreen() {
  const router = useRouter();
  const back = useBackIfFocused();
  const f = usePlantForm();
  const p = f.plant.data;

  const onSave = async () => {
    if (await f.save()) back();
  };

  return (
    <PageScroll testID="settings-plant-screen" keyboardDismissMode="interactive" contentContainerStyle={styles.page}>
      <NavBar title="Plant Profile" />
      {f.plant.isPending ? (
        <SkeletonCard lines={3} testID="plant-profile-loading" />
      ) : f.plant.error || !p ? (
        <ErrorState title="Plant profile" onRetry={() => void f.plant.refetch()} testID="plant-profile-error" />
      ) : (
        <>
          <PlantAvatar size={96} style={styles.avatar} />
          <ListSection
            header="Plant"
            footer={f.errors.nickname ?? f.errors.location ?? `Your plant uses this name when it talks to you. Up to ${NICKNAME_MAX} characters.`}
          >
            <Field
              label="Name"
              value={f.nickname}
              onChangeText={f.setNickname}
              editable={!f.saving}
              error={!!f.errors.nickname}
              returnKeyType="next"
              testID="plant-nickname"
            />
            <Field
              label="Location"
              value={f.location}
              onChangeText={f.setLocation}
              editable={!f.saving}
              placeholder="Living room"
              maxLength={LOCATION_MAX + 10}
              error={!!f.errors.location}
              separator
              testID="plant-location"
            />
            <SelectField
              label="Time Zone"
              value={f.timeZone ? timeZoneLabel(f.timeZone) : undefined}
              placeholder="Choose"
              onPress={() => router.push('/settings/timezone')}
              separator
              testID="plant-timezone"
            />
          </ListSection>
          <ListSection header="About" footer={f.saveError ?? undefined}>
            <Field label="Species" value={plantKind(p.profile)} editable={false} />
            <Field label="With you since" value={addedDate(p.created_at, p.timezone)} editable={false} separator />
          </ListSection>
          <Button size="large" label="Save" onPress={() => void onSave()} disabled={!f.dirty} loading={f.saving} testID="plant-save" style={styles.save} />
        </>
      )}
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  page: { gap: 8 },
  avatar: { alignSelf: 'center', marginVertical: 8 },
  save: { marginTop: 16 },
});
