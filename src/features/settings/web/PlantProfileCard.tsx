import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlantAvatar } from '@/components/agent';
import { Button, Card, ErrorState, Field, Notice, SelectField, SkeletonCard } from '@/components/ui';

import { usePlantForm } from '../hooks';
import { addedDate, LOCATION_MAX, NICKNAME_MAX, plantKind, timeZoneLabel } from '../model';
import { TimeZoneModal } from './TimeZoneModal';

export function PlantProfileCard() {
  const f = usePlantForm({ keep: true });
  const [picking, setPicking] = useState(false);
  const p = f.plant.data;
  if (f.plant.isPending) return <SkeletonCard minHeight={168} lines={2} testID="plant-profile-loading" />;
  if (f.plant.error || !p) {
    return <ErrorState title="Plant profile" onRetry={() => void f.plant.refetch()} retrying={f.plant.isFetching} testID="plant-profile-error" />;
  }
  return (
    <Card
      title="Plant profile"
      subtitle={`Name and species ${p.nickname} uses to talk about itself.`}
      testID="plant-profile"
      actions={
        <>
          <Button variant="secondary" label="Cancel" onPress={f.reset} disabled={!f.dirty || f.saving} />
          <Button label="Save changes" onPress={() => void f.save()} disabled={!f.dirty} loading={f.saving} testID="plant-save" />
        </>
      }
    >
      <View style={styles.body}>
        <PlantAvatar size={80} />
        <View style={styles.fields}>
          <Field
            label="Name"
            value={f.nickname}
            onChangeText={f.setNickname}
            maxLength={NICKNAME_MAX + 10}
            error={!!f.errors.nickname}
            hint={f.errors.nickname ?? undefined}
            style={styles.field}
            testID="plant-nickname"
          />
          <Field label="Species" value={plantKind(p.profile)} editable={false} style={styles.field} />
          <Field
            label="Location"
            value={f.location}
            onChangeText={f.setLocation}
            placeholder="e.g. Living room"
            maxLength={LOCATION_MAX + 10}
            error={!!f.errors.location}
            hint={f.errors.location ?? undefined}
            style={styles.field}
            testID="plant-location"
          />
          <SelectField
            label="Time zone"
            value={f.timeZone ? timeZoneLabel(f.timeZone) : undefined}
            placeholder="Choose a time zone"
            onPress={() => setPicking(true)}
            style={styles.field}
            testID="plant-timezone"
          />
          <Field label="With you since" value={addedDate(p.created_at, p.timezone)} editable={false} style={styles.field} />
        </View>
      </View>
      {f.saveError ? <Notice tone="warn">{f.saveError}</Notice> : null}
      <TimeZoneModal
        visible={picking}
        value={f.timeZone}
        onDismiss={() => setPicking(false)}
        onPick={(zone) => {
          f.setTimeZone(zone);
          setPicking(false);
        }}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 24 },
  fields: { flexGrow: 1, flexBasis: 240, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  field: { width: 220, maxWidth: '100%', alignSelf: 'auto' },
});
