import { useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { hrefs } from '@/components/shell';
import { MotionPressable } from '@/components/motion';
import { colors, typography } from '@/theme';

import { useAgentPlant } from './useAgentPlant';

export function backToPlantLabel(name: string): string {
  return `Back to ${name}`;
}

export function BackToPlantButton() {
  const { name } = useAgentPlant();
  const router = useRouter();
  return (
    <MotionPressable
      accessibilityRole="link"
      accessibilityLabel={backToPlantLabel(name)}
      onPress={() => (router.canGoBack() ? router.dismissTo(hrefs.home) : router.replace(hrefs.home))}
      pressScale="control"
      testID="back-to-plant"
      style={({ hovered }) => [styles.button, hovered && styles.hovered]}
    >
      <Text style={styles.label}>{backToPlantLabel(name)}</Text>
    </MotionPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  hovered: { backgroundColor: colors.bg.sidebar },
  label: { ...typography.buttonSmall, color: colors.text.primary },
});
