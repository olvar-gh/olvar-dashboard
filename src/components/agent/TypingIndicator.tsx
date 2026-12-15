import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { TypingDots } from '@/components/motion';
import { agentRadius, colors } from '@/theme';

export type TypingIndicatorProps = {
  name: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function TypingIndicator({ name, style, testID }: TypingIndicatorProps) {
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${name} is typing`}
      accessibilityLiveRegion="polite"
      style={[styles.bubble, style]}
    >
      <TypingDots />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    borderTopLeftRadius: agentRadius.bubble,
    borderTopRightRadius: agentRadius.bubble,
    borderBottomRightRadius: agentRadius.bubble,
    borderBottomLeftRadius: agentRadius.bubbleTail,
  },
});
