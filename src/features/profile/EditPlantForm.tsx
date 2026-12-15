import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Field, Notice, SelectField } from '@/components/ui';
import { usePlantForm } from '@/features/settings/hooks';
import { LOCATION_MAX, NICKNAME_MAX, timeZoneLabel } from '@/features/settings/model';
import { TimeZoneModal } from '@/features/settings/web/TimeZoneModal';

export function EditPlantForm({ onDone }: { onDone: () => void }) {
  const f = usePlantForm();
  const [picking, setPicking] = useState(false);
  const cancel = () => {
    f.reset();
    onDone();
  };
  const save = async () => {
    if (await f.save()) onDone();
  };
  return (
    <View style={styles.form} testID="profile-edit-form">
      <Field
        label="Name"
        value={f.nickname}
        onChangeText={f.setNickname}
        maxLength={NICKNAME_MAX + 10}
        error={!!f.errors.nickname}
        hint={f.errors.nickname ?? `Up to ${NICKNAME_MAX} characters.`}
        editable={!f.saving}
        testID="profile-edit-name"
      />
      <Field
        label="Spot"
        value={f.location}
        onChangeText={f.setLocation}
        placeholder="e.g. Living room"
        maxLength={LOCATION_MAX + 10}
        error={!!f.errors.location}
        hint={f.errors.location ?? undefined}
        editable={!f.saving}
        testID="profile-edit-spot"
      />
      <SelectField
        label="Time zone"
        value={f.timeZone ? timeZoneLabel(f.timeZone) : undefined}
        placeholder="Choose a time zone"
        hint="From today, check-ins, quiet hours and care days follow this zone. Past days stay as recorded."
        disabled={f.saving}
        onPress={() => setPicking(true)}
        testID="profile-edit-timezone"
      />
      {f.saveError ? (
        <Notice tone="warn" testID="profile-edit-error">
          {f.saveError}
        </Notice>
      ) : null}
      <View style={styles.actions}>
        <Button variant="secondary" label="Cancel" onPress={cancel} disabled={f.saving} testID="profile-edit-cancel" />
        <Button label="Save" onPress={() => void save()} disabled={!f.dirty} loading={f.saving} testID="profile-edit-save" />
      </View>
      <TimeZoneModal
        visible={picking}
        value={f.timeZone}
        onDismiss={() => setPicking(false)}
        onPick={(zone) => {
          f.setTimeZone(zone);
          setPicking(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16, maxWidth: 480 },
  actions: { flexDirection: 'row', gap: 12 },
});
