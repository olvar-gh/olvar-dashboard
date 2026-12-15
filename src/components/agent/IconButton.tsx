import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icons';
import { MotionPressable } from '@/components/motion';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { colors } from '@/theme';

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
      style={[shape, style]}
    >
      <GlassSurface interactive testID={testID} style={[StyleSheet.absoluteFill, shape]} />
      <View style={[styles.center, disabled && styles.disabled]}>
        <Icon name={icon} size={22} color={colors.text.primary} />
      </View>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
});
