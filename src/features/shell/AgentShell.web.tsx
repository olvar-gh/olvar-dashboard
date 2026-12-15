import { StyleSheet, View } from 'react-native';

import { WebStack } from '@/components/shell';
import { NotificationsHost } from '@/features/notifications';
import { colors } from '@/theme';

export function AgentShell() {
  return (
    <View style={styles.root}>
      <WebStack overlays={['calibrate']} />
      <NotificationsHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, backgroundColor: colors.bg.canvas },
});
