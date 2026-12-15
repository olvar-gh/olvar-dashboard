import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlantAvatar, StatusChip } from '@/components/agent';
import { Button, ErrorState, SkeletonCard } from '@/components/ui';
import { PanelLayout, type PanelProps } from '@/features/shell';

import { EditPlantForm } from './EditPlantForm';
import { CareSection, FactsSection, PersonalitySection, WatchSection } from './ProfileSections';
import { useProfile } from './useProfile';

export function ProfilePanel({ onClose, presentation }: PanelProps) {
  const p = useProfile();
  const [editing, setEditing] = useState(false);
  const drawer = presentation === 'drawer';
  return (
    <PanelLayout title={p.name} subtitle={p.view?.drawerDetail} onClose={onClose} presentation={presentation} testID="profile-panel">
      {!p.view ? (
        p.loadFailed ? <ErrorState title="Profile" onRetry={p.retry} testID="profile-error" /> : <SkeletonCard lines={3} testID="profile-loading" />
      ) : editing ? (
        <EditPlantForm onDone={() => setEditing(false)} />
      ) : (
        <>
          <View style={styles.top}>
            <PlantAvatar size={80} mood={p.view.status?.mood} testID="profile-avatar" />
            <View style={styles.topText}>
              {p.view.status ? <StatusChip mood={p.view.status.mood} label={p.view.status.label} testID="profile-status" /> : null}
            </View>
            <Button variant="secondary" label="Edit plant profile" onPress={() => setEditing(true)} testID="profile-edit" />
          </View>
          <View style={drawer ? styles.columns : styles.stack}>
            <View style={drawer ? styles.column : styles.stacked} testID="profile-column">
              <WatchSection view={p.view} />
              <PersonalitySection view={p.view} />
            </View>
            <View style={drawer ? styles.column : styles.stacked} testID="profile-column">
              <CareSection view={p.view} unavailable={p.careError} />
              <FactsSection view={p.view} />
            </View>
          </View>
        </>
      )}
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  topText: { flex: 1, minWidth: 160 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  stack: { gap: 24 },
  column: { flex: 1, minWidth: 0, gap: 24 },
  stacked: { gap: 24 },
});
