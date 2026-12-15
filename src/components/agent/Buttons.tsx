import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type SemanticIconName } from '@/components/icons';
import { MotionPressable, type HapticKind } from '@/components/motion';
import { agentRadius, colors, typography } from '@/theme';

export type ButtonSize = 'regular' | 'compact';

type CommonProps = {
  label: string;
  onPress?: () => void;
  size?: ButtonSize;
  icon?: SemanticIconName;
  disabled?: boolean;
  loading?: boolean;
  haptic?: HapticKind;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type PrimaryButtonProps = CommonProps;

const OLIVE_HOVER = '#4f5945';
const TINT_HOVER = '#e6eadf';
const TINT_PRESSED = '#e2e6da';

export function PrimaryButton({ label, onPress, size = 'regular', icon, disabled = false, loading = false, haptic, accessibilityLabel, accessibilityHint, style, testID }: PrimaryButtonProps) {
  const inactive = disabled || loading;
  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      haptic={haptic}
      pressScale="control"
      testID={testID}
      style={({ hovered }) => [styles.base, sizes[size], styles.primary, hovered && !inactive && { backgroundColor: OLIVE_HOVER }, disabled && styles.disabled, style]}
    >
      <Content label={label} icon={icon} loading={loading} color={colors.surface.card} />
    </MotionPressable>
  );
}

export type PlainButtonProps = CommonProps & {
  variant?: 'tinted' | 'text';
};

export function PlainButton({ label, onPress, size = 'regular', icon, disabled = false, loading = false, haptic, variant = 'tinted', accessibilityLabel, accessibilityHint, style, testID }: PlainButtonProps) {
  const inactive = disabled || loading;
  const tinted = variant === 'tinted';
  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      haptic={haptic}
      pressScale="control"
      testID={testID}
      style={({ hovered, pressed }) => [
        styles.base,
        sizes[size],
        tinted && styles.tinted,
        hovered && !inactive && { backgroundColor: TINT_HOVER },
        pressed && !inactive && { backgroundColor: TINT_PRESSED },
        disabled && styles.disabled,
        style,
      ]}
    >
      <Content label={label} icon={icon} loading={loading} color={colors.brand.olive} />
    </MotionPressable>
  );
}

function Content({ label, icon, loading, color }: { label: string; icon?: SemanticIconName; loading: boolean; color: string }) {
  return (
    <View style={styles.content}>
      {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Icon name={icon} size={18} color={color} /> : null}
      <Text numberOfLines={2} style={[styles.label, { color }]}>
        {label}
      </Text>
    </View>
  );
}

const sizes = StyleSheet.create({
  regular: { minHeight: 50 },
  compact: { minHeight: 44 },
});

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: agentRadius.pill,
  },
  primary: { backgroundColor: colors.brand.olive },
  tinted: { backgroundColor: colors.brand.sageTint },
  disabled: { opacity: 0.4 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { ...typography.iosSubheadlineEmphasized, textAlign: 'center' },
});
