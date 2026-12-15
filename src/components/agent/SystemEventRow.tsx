import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type SemanticIconName } from '@/components/icons';
import { agentRadius, colors, typography } from '@/theme';

export type SystemEventRowProps = {
  kind: 'care' | 'date' | 'alert';
  text: string;
  icon?: SemanticIconName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function SystemEventRow({ kind, text, icon, style, testID }: SystemEventRowProps) {
  if (kind === 'date') {
    return (
      <View testID={testID} style={[styles.center, style]}>
        <Text accessibilityRole="header" style={styles.date}>
          {text}
        </Text>
      </View>
    );
  }
  const alert = kind === 'alert';
  return (
    <View testID={testID} style={[styles.center, style]}>
      <View accessible accessibilityRole="text" accessibilityLabel={text} style={[styles.pill, alert ? styles.alert : styles.care]}>
        <Icon name={icon ?? (alert ? 'offline' : 'water')} size={alert ? 16 : 14} color={alert ? colors.status.alert : colors.text.primary} />
        <Text style={styles.label}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 6,
    borderRadius: agentRadius.pill,
  },
  care: { backgroundColor: colors.brand.sageTint },
  alert: { backgroundColor: colors.data.tempTint },
  label: { ...typography.iosFootnoteEmphasized, color: colors.text.primary },
  date: { ...typography.iosCaption1Emphasized, color: colors.text.secondary, paddingVertical: 4 },
});
