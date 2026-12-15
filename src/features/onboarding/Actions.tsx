import { Platform, StyleSheet, Text } from 'react-native';

import { Enter, MotionPressable, useReduceMotion } from '@/components/motion';
import { agentRadius, colors, radius, typography, useBreakpoint } from '@/theme';

import { ActionSurface } from './ActionSurface';

type Action = { label: string; onPress: () => void; testID: string };

export function useDesktopLayout() {
  const { tier } = useBreakpoint();
  return Platform.OS === 'web' && tier !== 'compact';
}

export function Actions({ primary, secondary, gap = 16 }: { primary: Action; secondary: Action; gap?: number }) {
  const desktop = useDesktopLayout();
  const reduced = useReduceMotion();
  return (
    <Enter kind="fade" delay={reduced ? 0 : 400} style={desktop ? styles.row : { gap }}>
      {(desktop ? [secondary, primary] : [primary, secondary]).map((action) => {
        const prominent = action === primary;
        return (
          <MotionPressable
            key={action.testID}
            testID={action.testID}
            accessibilityLabel={action.label}
            onPress={action.onPress}
            style={({ hovered, pressed }) => [
              styles.button,
              desktop ? styles.desktop : styles.phone,
              prominent ? styles.primary : desktop && styles.outline,
              hovered && (prominent ? styles.primaryHover : styles.secondaryHover),
              pressed && !prominent && styles.secondaryHover,
            ]}
          >
            {prominent && <ActionSurface />}
            <Text style={[
              desktop ? styles.desktopLabel : styles.phoneLabel,
              prominent && styles.primaryLabel,
            ]}>
              {action.label}
            </Text>
          </MotionPressable>
        );
      })}
    </Enter>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 },
  button: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, maxWidth: '100%' },
  phone: { minHeight: 50, borderRadius: agentRadius.pill },
  desktop: { minHeight: 40, borderRadius: radius.buttonLarge },
  primary: { backgroundColor: colors.brand.olive },
  outline: { backgroundColor: colors.surface.card, borderWidth: 1, borderColor: colors.border.subtle },
  primaryHover: { backgroundColor: '#4f5945' },
  secondaryHover: { backgroundColor: '#f7f8f6' },
  desktopLabel: { ...typography.buttonLarge, textAlign: 'center', color: colors.text.primary },
  phoneLabel: { ...typography.iosBody, textAlign: 'center', color: colors.brand.olive },
  primaryLabel: { color: colors.surface.card, fontFamily: typography.buttonLarge.fontFamily, letterSpacing: 0 },
});
