import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { agentRadius, colors, typography } from '@/theme';

import { defaultDevice, type Device } from './shared';

export type ChatBubbleProps = {
  sender: 'plant' | 'user';
  children: ReactNode;
  device?: Device;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export const BUBBLE_TEXT_WIDTH: Record<Device, number> = { phone: 258, desktop: 520 };

export function ChatBubble({ sender, children, device = defaultDevice, accessibilityLabel, style, testID }: ChatBubbleProps) {
  const plant = sender === 'plant';
  const phone = device === 'phone';
  const text = typeof children === 'string' || typeof children === 'number';
  return (
    <View
      testID={testID}
      accessible={text}
      accessibilityLabel={text && accessibilityLabel ? `${accessibilityLabel}: ${children}` : undefined}
      style={[
        styles.bubble,
        phone ? styles.phone : styles.desktop,
        plant ? styles.plant : styles.user,
        { maxWidth: BUBBLE_TEXT_WIDTH[device] + 32 },
        style,
      ]}
    >
      {text ? (
        <Text selectable style={[phone ? styles.textPhone : styles.textDesktop, { color: plant ? colors.text.primary : colors.surface.card }]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    borderTopLeftRadius: agentRadius.bubble,
    borderTopRightRadius: agentRadius.bubble,
  },
  phone: { paddingVertical: 11 },
  desktop: { paddingVertical: 10 },
  plant: {
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderBottomLeftRadius: agentRadius.bubbleTail,
    borderBottomRightRadius: agentRadius.bubble,
  },
  user: {
    alignSelf: 'flex-end',
    backgroundColor: colors.brand.olive,
    borderBottomLeftRadius: agentRadius.bubble,
    borderBottomRightRadius: agentRadius.bubbleTail,
  },
  textPhone: { ...typography.iosBody },
  textDesktop: { ...typography.iosSubheadline },
});
