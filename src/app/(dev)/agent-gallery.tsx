import { useContext } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { AgentGallery } from '@/components/agent/gallery/AgentGallery';
import { colors, useAppFonts } from '@/theme';

export default function AgentGalleryScreen() {
  const [fontsLoaded, fontError] = useAppFonts();
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, bottom: 0 };
  if (!fontsLoaded && !fontError) return null;
  return (
    <ScrollView
      testID="agent-gallery-scroll"
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + (Platform.OS === 'web' ? 32 : 8), paddingBottom: insets.bottom + 48 }]}
    >
      <AgentGallery />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg.canvas },
  content: { paddingHorizontal: Platform.OS === 'web' ? 32 : 16 },
});
