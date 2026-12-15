import { StyleSheet, Text, View } from 'react-native';

import { PlantAvatar, StatusChip, type PlantAvatarSize } from '@/components/agent';
import { colors, typography } from '@/theme';

import type { ProfileView } from './model';

export function ProfileHero({ view, size = 112 }: { view: ProfileView; size?: PlantAvatarSize }) {
  return (
    <View style={styles.hero} testID="profile-hero">
      <PlantAvatar size={size} mood={view.status?.mood} testID="profile-avatar" />
      <View style={styles.text}>
        <View style={styles.identity}>
          <Text style={styles.name}>{view.identity}</Text>
          <Text style={styles.since}>{view.since}</Text>
        </View>
        {view.status ? <StatusChip mood={view.status.mood} label={view.status.label} style={styles.chip} testID="profile-status" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 16, paddingTop: 4, paddingBottom: 6 },
  text: { alignItems: 'center', gap: 12 },
  identity: { alignItems: 'center', gap: 4 },
  name: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary, textAlign: 'center' },
  since: { ...typography.iosFootnote, color: colors.text.secondary, textAlign: 'center' },
  chip: { alignSelf: 'center' },
});
