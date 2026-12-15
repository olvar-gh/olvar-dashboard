import { Platform, StyleSheet, Text, View } from 'react-native';

import { ListRow, ListSection } from '@/components/agent';
import { colors, typography } from '@/theme';

import type { ProfileRow, ProfileView } from './model';

const desktopRows = Platform.OS === 'web';

function Rows({ rows, testID }: { rows: ProfileRow[]; testID: string }) {
  return rows.map((row, i) => (
    <ListRow
      key={row.key}
      label={row.label}
      value={desktopRows ? undefined : row.value}
      subtitle={desktopRows ? row.value : undefined}
      icon={row.icon}
      iconTint={desktopRows ? colors.brand.sageTint : row.iosTint}
      separator={i > 0}
      testID={`${testID}-${row.key}`}
    />
  ));
}

export function WatchSection({ view }: { view: ProfileView }) {
  return (
    <ListSection header="What I watch" footer={view.watchFooter} testID="profile-watch">
      <Rows rows={view.watch} testID="profile-watch" />
    </ListSection>
  );
}

export function PersonalitySection({ view }: { view: ProfileView }) {
  return (
    <View style={styles.stack} testID="profile-personality">
      <ListSection header="Personality">
        <Text style={[styles.personality, desktopRows && styles.personalityDesktop]}>{view.personality}</Text>
      </ListSection>
      <ListSection footer={view.personalityFooter}>
        <Rows rows={view.personalityRows} testID="profile-personality" />
      </ListSection>
    </View>
  );
}

export function CareSection({ view, unavailable }: { view: ProfileView; unavailable: boolean }) {
  return (
    <ListSection header="Care history" footer={unavailable ? 'Care history could not be loaded.' : undefined} testID="profile-care">
      {view.care ? (
        <Rows rows={view.care} testID="profile-care" />
      ) : (
        <ListRow label={unavailable ? 'Not available' : 'Loading…'} testID="profile-care-pending" />
      )}
    </ListSection>
  );
}

export function FactsSection({ view }: { view: ProfileView }) {
  return (
    <ListSection header="Plant" testID="profile-facts">
      <Rows rows={view.facts} testID="profile-facts" />
    </ListSection>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  personality: { ...typography.iosBody, color: colors.text.primary, paddingHorizontal: 16, paddingVertical: 14 },
  personalityDesktop: { ...typography.iosSubheadline, padding: 16 },
});
