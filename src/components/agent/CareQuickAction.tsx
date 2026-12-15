import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { agentRadius, colors, typography } from '@/theme';

import { careIcon, type CareKind } from './shared';

export type CareQuickActionProps = {
  kind: CareKind;
  label: string;
  selected: boolean;
  onToggle: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function CareQuickAction({ kind, label, selected, onToggle, disabled = false, style, testID }: CareQuickActionProps) {
  return (
    <MotionPressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onToggle}
      haptic="selection"
      pressScale="control"
      testID={testID}
      style={({ hovered }) => [
        styles.chip,
        selected ? styles.selected : styles.idle,
        hovered && !selected && styles.hovered,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={careIcon[kind]} size={18} color={colors.text.primary} />
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 44,
    paddingVertical: 8,
    borderRadius: agentRadius.pill,
  },
  idle: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.subtle, paddingLeft: 12, paddingRight: 16 },
  selected: { backgroundColor: colors.brand.sageTint, borderWidth: 1.5, borderColor: colors.brand.sage, paddingLeft: 11.5, paddingRight: 15.5 },
  hovered: { backgroundColor: colors.bg.canvas },
  disabled: { opacity: 0.4 },
  label: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
});
