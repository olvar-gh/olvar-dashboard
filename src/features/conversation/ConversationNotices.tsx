import { StyleSheet, Text, View } from 'react-native';

import { PlainButton } from '@/components/agent';
import { Icon } from '@/components/icons';
import { agentRadius, colors, typography } from '@/theme';

import type { ConversationModel } from './useConversation';

export function ConversationNotices({ chat }: { chat: ConversationModel }) {
  if (!chat.rateLimit && !chat.notice && !chat.limit) return null;
  return (
    <View style={styles.stack}>
      {chat.rateLimit ? (
        <View testID="conversation-rate-limit" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
          <Icon name="clock" size={16} color={colors.status.warn} />
          <Text style={styles.text}>{chat.rateLimit}</Text>
        </View>
      ) : null}
      {chat.limit ? (
        <View testID="conversation-limit" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
          <Icon name="alert" size={16} color={colors.status.warn} />
          <Text style={styles.text}>{chat.limit}</Text>
        </View>
      ) : null}
      {chat.notice ? (
        <View testID="conversation-offline" accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.notice}>
          <Icon name="offline" size={16} color={colors.status.alert} />
          <Text style={styles.text}>{chat.notice}</Text>
          <PlainButton label="Dismiss" variant="text" size="compact" onPress={chat.dismissNotice} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8, marginBottom: 8 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: agentRadius.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.surface.card,
  },
  text: { ...typography.iosFootnote, color: colors.text.primary, flex: 1, minWidth: 0 },
});
