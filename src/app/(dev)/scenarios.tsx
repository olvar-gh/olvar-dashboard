import { useRouter } from 'expo-router';
import { useContext } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { MotionPressable } from '@/components/motion';
import { agentScenarios, hrefs, useScenarioSwitch } from '@/components/shell';
import { colors, typography } from '@/theme';

export default function ScenariosScreen() {
  const insets = useContext(SafeAreaInsetsContext) ?? { top: 0, bottom: 0 };
  const scenarioSwitch = useScenarioSwitch();
  const router = useRouter();
  const enabled = scenarioSwitch !== null;
  return (
    <ScrollView
      testID="scenarios"
      style={styles.page}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}
    >
      <Text accessibilityRole="header" style={styles.title}>
        Fixture scenarios
      </Text>
      {enabled ? (
        <View style={styles.list}>
          {agentScenarios.map((scenario) => {
            const selected = scenarioSwitch.scenario === scenario;
            return (
              <MotionPressable
                key={scenario}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={scenario}
                testID={`scenario-${scenario}`}
                onPress={() => {
                  scenarioSwitch.choose(scenario);
                  router.replace(Platform.OS === 'web' ? { pathname: hrefs.home, params: { scenario } } : hrefs.home);
                }}
                style={({ hovered }) => [styles.row, selected && styles.rowSelected, hovered && styles.rowHover]}
              >
                <Text style={styles.label}>{scenario}</Text>
                {selected ? <Text style={styles.selected}>Selected</Text> : null}
              </MotionPressable>
            );
          })}
        </View>
      ) : (
        <Text style={styles.body}>Scenarios are available only with the fixtures data source.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg.canvas },
  content: { paddingHorizontal: 16, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  rowSelected: { borderColor: colors.brand.sage },
  rowHover: { backgroundColor: colors.bg.sidebar },
  label: { ...typography.iosBody, color: colors.text.primary },
  selected: { ...typography.iosFootnote, color: colors.text.secondary },
  body: { ...typography.iosBody, color: colors.text.secondary },
});
