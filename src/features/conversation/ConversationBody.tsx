import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState, PlainButton, type Device } from '@/components/agent';

import { ConversationTransition } from './ConversationTransition';
import type { MessageAnchors } from './messageScroll';
import { emptyBody, emptyTitle, starterChips } from './model';
import { MessageList } from './MessageList';
import { QuickReplies } from './QuickReplies';
import type { ConversationModel } from './useConversation';

export function useEntranceBaseline(ready: boolean, messages: ConversationModel['messages']) {
  const [baseline, setBaseline] = useState<number | null>(null);
  const newest = messages.at(-1)?.id ?? 0;
  if (ready && baseline == null) setBaseline(newest);
  return (id: number) => baseline != null && id > baseline;
}

export function useEcho(pending: string | null) {
  const [echo, setEcho] = useState<string | null>(null);
  if (pending && pending !== echo) setEcho(pending);
  return echo;
}

export function isEmptyConversation(chat: ConversationModel): boolean {
  return chat.ready && chat.messages.length === 0 && !chat.pending && !chat.sending && chat.failed.length === 0;
}

export type ConversationBodyProps = {
  chat: ConversationModel;
  device: Device;
  setup?: ReactNode;
  onLoadOlder: () => void;
  anchors: MessageAnchors;
};

export function ConversationBody({ chat, device, setup, onLoadOlder, anchors }: ConversationBodyProps) {
  const isNew = useEntranceBaseline(chat.ready, chat.messages);
  const echo = useEcho(chat.pending);

  if (!chat.ready && chat.history.isError) {
    return (
      <EmptyState
        icon="offline"
        title="Couldn't load the conversation"
        body="Check your connection and try again."
        testID="conversation-load-error"
      >
        <PlainButton label="Try again" loading={chat.history.isFetching} onPress={() => void chat.history.refetch()} />
      </EmptyState>
    );
  }
  return (
    <ConversationTransition loading={!chat.ready}>
      <ConversationContent chat={chat} device={device} setup={setup} onLoadOlder={onLoadOlder} anchors={anchors} isNew={isNew} echo={echo} />
    </ConversationTransition>
  );
}

function ConversationContent({
  chat, device, setup, onLoadOlder, anchors, isNew, echo,
}: ConversationBodyProps & { isNew: (id: number) => boolean; echo: string | null }) {
  if (isEmptyConversation(chat)) {
    if (setup) return <View style={styles.center} testID="conversation-setup">{setup}</View>;
    return (
      <View style={styles.center}>
        <EmptyState title={emptyTitle(chat.name)} body={emptyBody(chat.checkInMode)} animate testID="conversation-empty">
          <QuickReplies
            testID="conversation-starters"
            device={device}
            align="center"
            animate={false}
            disabled={!!chat.rateLimit}
            replies={starterChips(chat.name).map((chip) => ({
              key: chip.label,
              label: chip.label,
              icon: chip.icon,
              onPress: () => void chat.submit(chip.label),
            }))}
          />
        </EmptyState>
      </View>
    );
  }
  return (
    <View style={styles.body}>
      {setup ? <View testID="conversation-setup">{setup}</View> : null}
      {chat.history.hasNextPage ? (
        <PlainButton
          label="Show earlier messages"
          variant="text"
          size="compact"
          loading={chat.history.isFetchingNextPage}
          onPress={onLoadOlder}
          style={styles.older}
          testID="conversation-load-older"
        />
      ) : null}
      <MessageList chat={chat} device={device} isNew={isNew} echo={echo} anchors={anchors} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  older: { alignSelf: 'center' },
  center: { flexGrow: 1, justifyContent: 'center' },
});
