import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type SemanticIconName } from '@/components/icons';
import { boxShadow, colors, elevation, type Mood } from '@/theme';

export type Device = 'phone' | 'desktop';

export const defaultDevice: Device = Platform.OS === 'web' ? 'desktop' : 'phone';

export const floatingShadow = boxShadow(elevation.floating);

export type CareKind = 'watered' | 'misted' | 'fertilised' | 'repotted' | 'moved';

export const careIcon: Record<CareKind, SemanticIconName> = {
  watered: 'water',
  misted: 'humidity',
  fertilised: 'sparkle',
  repotted: 'sprout',
  moved: 'move',
};

export type Metric = 'soil' | 'light' | 'warmth' | 'air';

export const metricStyle: Record<Metric, { icon: SemanticIconName; color: string; tint: string }> = {
  soil: { icon: 'water', color: colors.data.water, tint: colors.data.waterTint },
  light: { icon: 'light', color: colors.data.light, tint: colors.data.lightTint },
  warmth: { icon: 'temperature', color: colors.data.temp, tint: colors.data.tempTint },
  air: { icon: 'humidity', color: colors.data.humidity, tint: colors.data.humidityTint },
};

export type IconBadgeProps = {
  icon: SemanticIconName;
  size: number;
  glyph: number;
  tint?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function IconBadge({ icon, size, glyph, tint = colors.brand.sageTint, color = colors.text.primary, style }: IconBadgeProps) {
  return (
    <View aria-hidden style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: tint }, style]}>
      <Icon name={icon} size={glyph} color={color} />
    </View>
  );
}

export function MoodDot({ color, size = 8, style }: { color: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return <View aria-hidden style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

export function isMood(value: unknown): value is Mood {
  return typeof value === 'string' && value in moodLabelFallback;
}

export const moodLabelFallback: Record<Mood, string> = {
  thriving: 'thriving',
  thirsty: 'thirsty',
  needs_light: 'needs light',
  too_cold: 'too cold',
  too_warm: 'too warm',
  resting: 'resting',
  uneasy: 'uneasy',
  offline: 'sensor offline',
  no_data: 'no readings yet',
};

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
