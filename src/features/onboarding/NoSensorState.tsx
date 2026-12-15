import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Enter, useReduceMotion } from '@/components/motion';
import { PanelLayout, usePanel, type PanelProps } from '@/features/shell';
import { colors, typography } from '@/theme';

import { Actions } from './Actions';

export function NoSensorState() {
  const panel = usePanel();
  const reduced = useReduceMotion();
  const openHelp = () => panel.open('pairing');
  return (
    <View style={styles.center} testID="no-sensor">
      <View style={styles.card}>
        <Enter kind="message" delay={reduced ? 0 : 120} style={styles.intro}>
          <Text accessibilityRole="header" style={styles.title}>I can&apos;t feel anything yet</Text>
          <Text style={styles.body}>
            Connect my sensor through the gateway so I can tell you how I&apos;m doing.
          </Text>
        </Enter>
        <Actions
          gap={12}
          primary={{ label: 'Pair sensor', onPress: openHelp, testID: 'no-sensor-pair' }}
          secondary={{ label: 'How pairing works', onPress: openHelp, testID: 'no-sensor-help' }}
        />
      </View>
    </View>
  );
}

export function PairingHelpPanel({ onClose, presentation }: PanelProps) {
  return (
    <PanelLayout
      title="How pairing works"
      subtitle="You set up the sensor on your ESP32 and Raspberry Pi. The app shows the readings once they arrive."
      onClose={onClose}
      presentation={presentation}
      testID="pairing-panel"
    >
      <View style={styles.step}>
        <Text accessibilityRole="header" style={styles.heading}>1. Prepare the sensor</Text>
        <Text style={styles.copy}>
          Flash the ESP32 with olvar-firmware over USB. Find the device ID in the serial monitor when the sensor starts.
        </Text>
        <Link style={styles.link} href="https://github.com/olvar-gh/olvar-firmware#readme" target="_blank">
          Open the firmware README
        </Link>
      </View>
      <View style={styles.step}>
        <Text accessibilityRole="header" style={styles.heading}>2. Register the sensor</Text>
        <Text style={styles.copy}>
          On the Raspberry Pi, run the olvar-gateway setup with your account email and the device ID. Create an MQTT user for that ID.
        </Text>
        <Link style={styles.link} href="https://github.com/olvar-gh/olvar-gateway#deploying" target="_blank">
          Open the gateway README
        </Link>
      </View>
      <View style={styles.step}>
        <Text accessibilityRole="header" style={styles.heading}>3. Connect to the gateway</Text>
        <Text style={styles.copy}>
          In the sensor setup, connect to Wi-Fi and enter the Pi’s address and the sensor’s MQTT credentials.
          The sensor sends a reading every minute. Reload Olvar after the first reading arrives.
        </Text>
      </View>
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '100%',
    maxWidth: 480,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    gap: 12,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderRadius: 24,
  },
  intro: { gap: 12 },
  title: { ...typography.iosTitle3Emphasized, color: colors.text.primary, textAlign: 'center' },
  body: { ...typography.iosSubheadline, color: colors.text.secondary, textAlign: 'center' },
  step: { gap: 6 },
  heading: { ...typography.iosSubheadlineEmphasized, color: colors.text.primary },
  copy: { ...typography.iosSubheadline, color: colors.text.secondary },
  link: { ...typography.iosSubheadlineEmphasized, paddingVertical: 12, color: colors.brand.olive, textDecorationLine: 'underline' },
});
