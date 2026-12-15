import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { QuickReplyChip, type Device } from '@/components/agent';
import type { SemanticIconName } from '@/components/icons';
import { Enter, exiting, useReduceMotion } from '@/components/motion';

export type QuickReply = { key: string; label: string; icon: SemanticIconName; onPress: () => void };

export type QuickRepliesProps = {
  replies: QuickReply[];
  device: Device;
  animate: boolean;
  disabled?: boolean;
  align?: 'start' | 'center';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function QuickReplies({ replies, device, animate, disabled = false, align = 'start', style, testID }: QuickRepliesProps) {
  const reduced = useReduceMotion();
  const row = device === 'desktop' || align === 'center';
  return (
    <View
      testID={testID}
      accessibilityRole="toolbar"
      accessibilityLabel="Suggested replies"
      style={[styles.root, row ? styles.row : styles.column, align === 'center' && styles.center, style]}
    >
      {replies.map((reply, index) => (
        <Animated.View key={reply.key} exiting={exiting('chip', { reduced, index })}>
          <Enter kind="chip" index={index} animate={animate}>
            <QuickReplyChip
              label={reply.label}
              icon={reply.icon}
              disabled={disabled}
              onPress={reply.onPress}
              testID={testID && `${testID}-${index}`}
            />
          </Enter>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  column: { alignItems: 'flex-start' },
  center: { justifyContent: 'center' },
});
