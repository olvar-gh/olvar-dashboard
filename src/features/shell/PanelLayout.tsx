import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/agent';
import { iosGroupedBackground } from '@/components/ui/color';
import { colors, typography } from '@/theme';

import { PANEL_TITLE_ID, type PanelLayoutProps } from './PanelLayout.types';

export { PANEL_TITLE_ID, type PanelLayoutProps } from './PanelLayout.types';

export function PanelLayout({ title, subtitle, onClose, presentation, children, testID }: PanelLayoutProps) {
  const insets = useSafeAreaInsets();
  if (presentation === 'page') {
    return (
      <ScrollView
        testID={testID}
        contentInsetAdjustmentBehavior="automatic"
        style={styles.page}
        contentContainerStyle={[styles.pageContent, { paddingBottom: insets.bottom + 32 }]}
      >
        {children}
      </ScrollView>
    );
  }
  return (
    <ScrollView
      testID={testID}
      style={styles.sheet}
      contentContainerStyle={[styles.sheetContent, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text accessibilityRole="header" nativeID={PANEL_TITLE_ID} style={styles.title}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <IconButton icon="close" accessibilityLabel="Close" onPress={onClose} testID={testID && `${testID}-close`} />
      </View>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: iosGroupedBackground },
  pageContent: { paddingHorizontal: 16, paddingTop: 8, gap: 20 },
  sheet: { flex: 1, backgroundColor: colors.bg.canvas },
  sheetContent: { paddingHorizontal: 16, paddingTop: 20, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  titles: { flex: 1, minWidth: 0, gap: 2, paddingTop: 4 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  subtitle: { ...typography.iosFootnote, color: colors.text.secondary },
});
