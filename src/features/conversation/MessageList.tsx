import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  CareActionCard, ChatBubble, MessageMeta, PlainButton, PlantAvatar, SystemEventRow, TypingIndicator, UnreadDivider,
  unreadLabel, type CareActionCardProps, type Device,
} from '@/components/agent';
import { Enter, exiting, useReduceMotion } from '@/components/motion';
import type { ChatMessageRow } from '@/data';
import { formatCareKinds } from '@/domain/care';
import { colors, typography } from '@/theme';

import { messageAnchorId, type MessageAnchors } from './messageScroll';
import { suggestionIcon } from './model';
import { QuickReplies } from './QuickReplies';
import { userMessageText, type CarePromptView, type PlantEntry, type TimelineItem } from './timeline';
import type { CardOverride, ConversationModel } from './useConversation';

export const AVATAR_SIZE: Record<Device, 28 | 32> = { phone: 28, desktop: 32 };
const AVATAR_GAP = 8;

export function burstIndex(messages: readonly ChatMessageRow[], id: number): number {
  const position = messages.findIndex((m) => m.id === id);
  let index = 0;
  for (let i = position - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role === 'user' && m.kind !== 'care_logged') break;
    if (m.kind !== 'care_logged') index++;
  }
  return index;
}

export function cardProps(
  view: CarePromptView,
  override: CardOverride | undefined,
  formatTime: (at: string) => string,
): Pick<CareActionCardProps, 'state' | 'careKind' | 'title' | 'body' | 'loggedTitle' | 'loggedTime' | 'error'> & {
  remindLabel: string | null;
  reminderSet: boolean;
} {
  const logged = override?.state === 'logged' || override?.state === 'logging';
  const reminding = override?.state === 'reminding' ? formatTime(override.at) : null;
  const reminderTime = reminding ?? view.reminderTime;
  return {
    state: logged || view.state === 'logged' ? 'logged' : 'ask',
    careKind: view.careKind,
    title: view.title,
    body: view.body,
    loggedTitle: logged ? formatCareKinds([view.careKind]) : (view.loggedTitle ?? undefined),
    loggedTime: logged && override && 'at' in override ? formatTime(override.at) : (view.loggedTime ?? undefined),
    error: override?.state === 'error' ? override.message : undefined,
    remindLabel: reminderTime ? `Reminder set for ${reminderTime}` : (view.remind?.label ?? null),
    reminderSet: reminderTime != null,
  };
}

export type MessageListProps = {
  chat: ConversationModel;
  device: Device;
  isNew: (id: number) => boolean;
  echo: string | null;
  anchors: MessageAnchors;
};

function Anchor({ id, anchors, children }: { id: number; anchors: MessageAnchors; children: ReactNode }) {
  return (
    <View ref={anchors.ref(id)} nativeID={messageAnchorId(id)} collapsable={false}>
      {children}
    </View>
  );
}

export function MessageList({ chat, device, isNew, echo, anchors }: MessageListProps) {
  const reduced = useReduceMotion();
  const indent = AVATAR_SIZE[device] + AVATAR_GAP;
  const suggestions = chat.suggestions;
  return (
    <View style={styles.list} testID="conversation-messages">
      {chat.timeline.map((item) => (
        <TimelineRow key={item.key} item={item} chat={chat} device={device} isNew={isNew} echo={echo} anchors={anchors} />
      ))}
      {chat.pending ? (
        <Enter kind="message" own testID="conversation-pending">
          <ChatBubble sender="user" device={device} accessibilityLabel="You said">
            {chat.pending}
          </ChatBubble>
        </Enter>
      ) : null}
      {chat.failed.map((failure) => (
        <View key={failure.id} style={styles.failed} testID="conversation-failed">
          <ChatBubble sender="user" device={device} accessibilityLabel="Not sent" style={styles.faded}>
            {failure.text}
          </ChatBubble>
          <Text accessibilityRole="alert" style={[styles.error, styles.right]}>
            {failure.error}
          </Text>
          <View style={styles.actions}>
            {failure.retry ? <PlainButton label="Retry" size="compact" onPress={() => chat.retryFailed(failure.id)} /> : null}
            <PlainButton label="Dismiss" variant="text" size="compact" onPress={() => chat.dismissFailed(failure.id)} />
          </View>
        </View>
      ))}
      {chat.unanswered ? (
        <View style={styles.failed} testID="conversation-unanswered">
          <Text accessibilityRole="alert" style={[styles.error, styles.right]}>
            {chat.unanswered.error}
          </Text>
          <View style={styles.actions}>
            <PlainButton label="Ask again" size="compact" onPress={chat.retryUnanswered} />
          </View>
        </View>
      ) : null}
      {chat.typing ? (
        <Animated.View exiting={exiting('typing', { reduced })} style={[styles.plantRow]}>
          <View style={{ width: AVATAR_SIZE[device] }} />
          <Enter kind="message">
            <TypingIndicator name={chat.name} testID="conversation-typing" />
          </Enter>
        </Animated.View>
      ) : null}
      {suggestions ? (
        <QuickReplies
          testID="conversation-suggestions"
          device={device}
          animate={isNew(suggestions.messageId)}
          disabled={chat.sending || !!chat.rateLimit}
          style={{ paddingLeft: indent }}
          replies={suggestions.items.map((s) => ({
            key: `${suggestions.messageId}-${s.label}`,
            label: s.label,
            icon: suggestionIcon[s.action],
            onPress: () => chat.pressSuggestion(s),
          }))}
        />
      ) : null}
    </View>
  );
}

type RowProps = {
  item: TimelineItem;
  chat: ConversationModel;
  device: Device;
  isNew: (id: number) => boolean;
  echo: string | null;
  anchors: MessageAnchors;
};

function TimelineRow({ item, chat, device, isNew, echo, anchors }: RowProps) {
  switch (item.type) {
    case 'day':
      return <SystemEventRow kind="date" text={item.label} testID="conversation-day" />;
    case 'unread':
      return (
        <UnreadDivider
          label={unreadLabel(item.count)}
          read={chat.unread.divider?.read}
          onHidden={chat.unread.onHidden}
          testID="conversation-unread"
        />
      );
    case 'event':
      return (
        <Anchor id={item.id} anchors={anchors}>
          <Enter kind="eventRow" index={burstIndex(chat.messages, item.id)} animate={isNew(item.id)}>
            <SystemEventRow kind="care" text={item.label} icon={item.icon} testID="conversation-event" />
          </Enter>
        </Anchor>
      );
    case 'alert':
      return (
        <Anchor id={item.id} anchors={anchors}>
          <Enter kind="eventRow" animate={isNew(item.id)}>
            <SystemEventRow kind="alert" text={item.text} testID="conversation-alert" />
          </Enter>
        </Anchor>
      );
    case 'user':
      return (
        <View style={styles.userGroup}>
          {item.messages.map((message) => (
            <Enter
              key={message.id}
              kind="message"
              own
              index={burstIndex(chat.messages, message.id)}
              animate={isNew(message.id) && message.content !== echo}
              style={styles.right}
            >
              <Anchor id={message.id} anchors={anchors}>
                <ChatBubble
                  sender="user"
                  device={device}
                  accessibilityLabel={message.kind === 'care_logged' ? 'You logged' : 'You said'}
                  testID={message.kind === 'care_logged' ? 'conversation-care-receipt' : 'conversation-user-bubble'}
                >
                  {userMessageText(message)}
                </ChatBubble>
              </Anchor>
            </Enter>
          ))}
          <MessageMeta time={item.time} align="right" />
        </View>
      );
    case 'plant':
      return (
        <View style={styles.plantRow} testID="conversation-plant-group">
          <PlantAvatar size={AVATAR_SIZE[device]} mood={item.mood} />
          <View style={styles.plantStack}>
            {item.entries.map((entry) => (
              <Enter key={entry.message.id} kind="message" index={burstIndex(chat.messages, entry.message.id)} animate={isNew(entry.message.id)}>
                <Anchor id={entry.message.id} anchors={anchors}>
                  <PlantMessage entry={entry} chat={chat} device={device} />
                </Anchor>
              </Enter>
            ))}
            <MessageMeta time={item.time} basis={item.basis ?? undefined} />
          </View>
        </View>
      );
  }
}

function PlantMessage({ entry, chat, device }: { entry: PlantEntry; chat: ConversationModel; device: Device }) {
  const { message, card } = entry;
  return (
    <View style={styles.entry}>
      <ChatBubble sender="plant" device={device} accessibilityLabel={`${chat.name} said`} testID="conversation-plant-bubble">
        {message.content}
      </ChatBubble>
      {card ? <PromptCard id={message.id} view={card} chat={chat} device={device} /> : null}
    </View>
  );
}

function PromptCard({ id, view, chat, device }: { id: number; view: CarePromptView; chat: ConversationModel; device: Device }) {
  const { remindLabel, reminderSet, ...props } = cardProps(view, chat.cards[id], chat.formatTime);
  return (
    <CareActionCard
      {...props}
      device={device}
      testID={`care-card-${id}`}
      busy={chat.checkingCards}
      primary={{ label: view.logLabel, onPress: () => chat.logFromCard(id, view) }}
      secondary={remindLabel ? { label: remindLabel, done: reminderSet, onPress: () => chat.remindFromCard(id, view) } : undefined}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: 14 },
  plantRow: { flexDirection: 'row', alignItems: 'flex-start', gap: AVATAR_GAP },
  plantStack: { flex: 1, minWidth: 0, gap: 4, alignItems: 'flex-start' },
  entry: { gap: 4, alignItems: 'flex-start' },
  userGroup: { gap: 4, alignItems: 'flex-end' },
  right: { alignSelf: 'flex-end' },
  failed: { gap: 4, alignItems: 'flex-end' },
  faded: { opacity: 0.6 },
  error: { ...typography.iosFootnote, color: colors.status.alert },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
});
