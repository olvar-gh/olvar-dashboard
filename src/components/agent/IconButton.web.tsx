import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { boxShadow, colors, elevation } from '@/theme';

import type { IconButtonProps } from './IconButton.types';

export type { IconButtonProps } from './IconButton.types';

export function IconButton({ icon, accessibilityLabel, onPress, size = 50, disabled = false, style, testID }: IconButtonProps) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <MotionPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      pressScale="control"
      style={({ hovered }) => [styles.button, shape, hovered && !disabled && styles.hovered, disabled && styles.disabled, style]}
    >
      <View style={styles.center}>
        <Icon name={icon} size={22} color={colors.text.primary} />
      </View>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    boxShadow: boxShadow(elevation.iconButtonWeb),
  },
  hovered: { backgroundColor: colors.bg.sidebar },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
});
