import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { StyleSheet } from 'react-native';

import { agentRadius, colors } from '@/theme';

export function ActionSurface() {
  if (!isLiquidGlassAvailable()) return null;
  return (
    <GlassView
      isInteractive
      pointerEvents="none"
      tintColor={colors.brand.olive}
      style={[StyleSheet.absoluteFill, { borderRadius: agentRadius.pill }]}
    />
  );
}
