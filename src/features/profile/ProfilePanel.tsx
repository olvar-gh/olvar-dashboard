import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { PlainButton } from '@/components/agent';
import { ErrorState, SkeletonCard } from '@/components/ui';
import { PanelLayout, type PanelProps } from '@/features/shell';

import { ProfileHero } from './ProfileHero';
import { CareSection, FactsSection, PersonalitySection, WatchSection } from './ProfileSections';
import { useProfile } from './useProfile';

export function ProfilePanel({ onClose, presentation }: PanelProps) {
  const router = useRouter();
  const p = useProfile();
  return (
    <PanelLayout title={p.name} subtitle={p.view?.drawerDetail} onClose={onClose} presentation={presentation} testID="profile-panel">
      {p.view ? (
        <>
          <ProfileHero view={p.view} />
          <PlainButton
            label="Edit plant profile"
            size="compact"
            icon="sliders"
            onPress={() => router.push('/settings/plant')}
            style={styles.edit}
            testID="profile-edit"
          />
          <WatchSection view={p.view} />
          <PersonalitySection view={p.view} />
          <CareSection view={p.view} unavailable={p.careError} />
          <FactsSection view={p.view} />
        </>
      ) : p.loadFailed ? (
        <ErrorState title="Profile" onRetry={p.retry} testID="profile-error" />
      ) : (
        <SkeletonCard lines={3} testID="profile-loading" />
      )}
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  edit: { alignSelf: 'center', paddingHorizontal: 20 },
});
