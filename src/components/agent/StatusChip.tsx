import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { agentRadius, colors, moodColors, typography, type Mood } from '@/theme';

import { MoodDot } from './shared';

export type StatusChipProps = {
  mood: Mood;
  label: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function StatusChip({ mood, label, style, testID }: StatusChipProps) {
  return (
    <View testID={testID} accessible accessibilityRole="text" accessibilityLabel={`Status: ${label}`} style={[styles.chip, style]}>
      <MoodDot color={moodColors[mood]} />
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 30,
    borderRadius: agentRadius.pill,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  label: { ...typography.iosFootnoteEmphasized, color: colors.text.primary },
});
