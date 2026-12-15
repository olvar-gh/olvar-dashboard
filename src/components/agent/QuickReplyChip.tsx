import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type SemanticIconName } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { agentRadius, colors, typography } from '@/theme';

export type QuickReplyChipProps = {
  label: string;
  onPress: () => void;
  icon?: SemanticIconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const PRESSED = '#e2e6da';
const HOVERED = '#e6eadf';

export function QuickReplyChip({ label, onPress, icon = 'sparkle', disabled = false, style, testID }: QuickReplyChipProps) {
  return (
    <MotionPressable
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      haptic="selection"
      pressScale="control"
      testID={testID}
      style={({ pressed, hovered }) => [
        styles.chip,
        hovered && styles.hovered,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={icon} size={14} color={colors.brand.olive} />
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
    paddingLeft: 14,
    paddingRight: 16,
    paddingVertical: 8,
    borderRadius: agentRadius.pill,
    backgroundColor: colors.brand.sageTint,
  },
  hovered: { backgroundColor: HOVERED },
  pressed: { backgroundColor: PRESSED },
  disabled: { opacity: 0.4 },
  label: { ...typography.iosSubheadlineEmphasized, color: colors.brand.olive, flexShrink: 1 },
});
