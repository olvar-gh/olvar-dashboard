import { ScrollView, StyleSheet, Text, View, type TextProps, type TextStyle } from 'react-native';

import { IconButton } from '@/components/agent';
import { colors, typography } from '@/theme';

import { PANEL_TITLE_ID, type PanelLayoutProps } from './PanelLayout.types';

export { PANEL_TITLE_ID, type PanelLayoutProps } from './PanelLayout.types';

const focusableTitle = { tabIndex: -1 } as unknown as TextProps;

const programmaticFocusOnly = { outlineStyle: 'none' } as unknown as TextStyle;

export function PanelLayout({ title, subtitle, onClose, presentation, children, testID }: PanelLayoutProps) {
  if (presentation === 'popover') {
    return (
      <View testID={testID} style={styles.popover}>
        <Text {...focusableTitle} accessibilityRole="header" nativeID={PANEL_TITLE_ID} style={[styles.popoverTitle, programmaticFocusOnly]}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {children}
      </View>
    );
  }
  const phone = presentation === 'bottom-sheet';
  return (
    <View testID={testID} style={styles.root}>
      <View style={[styles.header, phone ? styles.headerPhone : styles.headerDrawer]}>
        <View style={styles.titles}>
          <Text {...focusableTitle} accessibilityRole="header" nativeID={PANEL_TITLE_ID} style={[styles.title, programmaticFocusOnly]}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        <IconButton icon="close" accessibilityLabel="Close" onPress={onClose} testID={testID && `${testID}-close`} />
      </View>
      <ScrollView style={styles.body} contentContainerStyle={[styles.bodyContent, phone ? styles.bodyPhone : styles.bodyDrawer]}>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  headerDrawer: { paddingHorizontal: 32, paddingTop: 32, paddingBottom: 8 },
  headerPhone: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  titles: { flex: 1, minWidth: 0, gap: 2, paddingTop: 4 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  subtitle: { ...typography.iosFootnote, color: colors.text.secondary },
  body: { flex: 1, minHeight: 0 },
  bodyContent: { gap: 24 },
  bodyDrawer: { paddingHorizontal: 32, paddingTop: 16, paddingBottom: 32 },
  bodyPhone: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  popover: { gap: 14 },
  popoverTitle: { ...typography.iosFootnoteEmphasized, color: colors.text.primary },
});
