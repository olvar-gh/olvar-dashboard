import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Composer } from '@/components/agent';
import { useReduceMotion } from '@/components/motion';
import { agentLayout, colors } from '@/theme';

import { ConversationBody } from './ConversationBody';
import { ConversationNotices } from './ConversationNotices';
import { Fade } from './Fade';
import { useMessageAnchors, useMessageScrollTarget } from './messageScroll';
import {
  bottomPadding, contentSizeScroll, isAtBottom, LOAD_OLDER_WITHIN, offsetAfterPrepend, scrollPosition, type FollowMode, type OlderAnchor,
} from './scroll';
import type { ConversationScreenProps } from './types';
import { useConversation } from './useConversation';
import { useKeyboardHeight } from './useKeyboardHeight';

const phone = agentLayout.iphone;
const SETTLE_MS = 1500;
const PROGRAMMATIC_SCROLL_MS = 450;
const DOCK_GAP = 4;
const KEYBOARD_GAP = 8;
const TOP_FADE_EXTRA = 8;
const BOTTOM_FADE_EXTRA = 12;

export function ConversationScreen({ topInset, setup }: ConversationScreenProps) {
  const reduced = useReduceMotion();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [atEnd, setAtEnd] = useState(true);
  const chat = useConversation({ atEnd });
  const [dockHeight, setDockHeight] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const follow = useRef<FollowMode>('none');
  const jumpUntil = useRef(0);
  const seenFirst = useRef(false);
  const dragged = useRef(false);
  const targeted = useRef(false);
  const olderFrom = useRef<OlderAnchor | null>(null);
  const followingUntil = useRef(0);
  const scrollAt = useRef({ offset: 0, height: 0 });
  const atEndRef = useRef(true);
  const viewport = useRef(0);
  const anchors = useMessageAnchors();

  const lastKey = chat.ready
    ? `${chat.messages.at(-1)?.id ?? 'none'}:${chat.pending ?? ''}:${chat.typing}:${chat.failed.length}:${chat.suggestions?.messageId ?? ''}`
    : null;
  useEffect(() => {
    if (lastKey == null) return;
    if (!seenFirst.current) {
      seenFirst.current = true;
      if (targeted.current) return;
      follow.current = 'jump';
      jumpUntil.current = Date.now() + SETTLE_MS;
    } else if (atEndRef.current && !targeted.current) {
      follow.current = 'animate';
    }
  }, [lastKey]);

  useEffect(() => {
    if (atEndRef.current && seenFirst.current && !targeted.current) follow.current = 'animate';
  }, [keyboard]);

  const oldestId = chat.messages[0]?.id;
  const onContentSizeChange = (_w: number, height: number) => {
    scrollAt.current = { ...scrollAt.current, height };
    const older = olderFrom.current;
    const anchored = older ? offsetAfterPrepend(older, height, oldestId) : null;
    if (anchored != null) {
      olderFrom.current = null;
      scroll.current?.scrollTo({ y: anchored, animated: false });
      return;
    }
    const action = contentSizeScroll({
      targeted: targeted.current,
      follow: follow.current,
      seenFirst: seenFirst.current,
      atEnd: atEndRef.current,
    });
    if (action === 'stay') return;
    if (action === 'end') {
      scroll.current?.scrollToEnd({ animated: false });
      return;
    }
    const animated = follow.current === 'animate' && !reduced;
    if (follow.current === 'animate' || Date.now() > jumpUntil.current) follow.current = 'none';
    if (animated) followingUntil.current = Date.now() + PROGRAMMATIC_SCROLL_MS;
    scroll.current?.scrollToEnd({ animated });
  };

  const loadOlder = (): Promise<unknown> => {
    if (!chat.history.hasNextPage || chat.history.isFetchingNextPage) return Promise.resolve();
    olderFrom.current = { ...scrollAt.current, oldestId };
    return chat.history.fetchNextPage();
  };

  const claimTarget = () => {
    targeted.current = true;
    follow.current = 'none';
    jumpUntil.current = 0;
    followingUntil.current = 0;
    atEndRef.current = false;
    setAtEnd(false);
  };

  const jumpToLatest = () => {
    targeted.current = false;
    atEndRef.current = true;
    setAtEnd(true);
    follow.current = 'jump';
    jumpUntil.current = Date.now() + SETTLE_MS;
    followingUntil.current = reduced ? 0 : Date.now() + PROGRAMMATIC_SCROLL_MS;
    scroll.current?.scrollToEnd({ animated: !reduced });
  };

  const scrollToMessage = (messageId: number) => {
    const node = anchors.get(messageId);
    const inner = scroll.current?.getInnerViewRef();
    if (!node || !inner) return false;
    node.measureLayout(inner, (_x, y) => {
      const end = Math.max(0, scrollAt.current.height - viewport.current);
      const top = Math.min(end, Math.max(0, y - topInset - phone.conversation.gap));
      const pinned = isAtBottom(top, viewport.current, scrollAt.current.height);
      follow.current = 'none';
      targeted.current = !pinned;
      atEndRef.current = pinned;
      setAtEnd(pinned);
      followingUntil.current = pinned && !reduced ? Date.now() + PROGRAMMATIC_SCROLL_MS : 0;
      scroll.current?.scrollTo({ y: top, animated: !reduced });
    });
    return true;
  };

  useMessageScrollTarget({
    ready: chat.loaded,
    messageIds: chat.messages.map((m) => m.id),
    hasOlder: !!chat.history.hasNextPage,
    loadingOlder: chat.history.isFetchingNextPage,
    loadOlder,
    refreshLatest: () => chat.history.refetch(),
    scrollTo: scrollToMessage,
    onRequest: claimTarget,
    onUnresolved: jumpToLatest,
  });

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const position = scrollPosition({
      offset: contentOffset.y,
      viewport: layoutMeasurement.height,
      content: contentSize.height,
      following: Date.now() < followingUntil.current,
      untouched: !dragged.current,
      targeted: targeted.current,
    });
    atEndRef.current = position.follow;
    setAtEnd(position.atBottom);
    scrollAt.current = { offset: contentOffset.y, height: contentSize.height };
    viewport.current = layoutMeasurement.height;
    if (dragged.current && contentOffset.y < LOAD_OLDER_WITHIN) loadOlder();
  };

  const lifted = keyboard > 0;
  const dockBottom = lifted ? keyboard + KEYBOARD_GAP : insets.bottom + DOCK_GAP;
  const contentBottom = bottomPadding(dockHeight, dockBottom) + phone.conversation.gap;

  return (
    <View testID="conversation-screen" style={styles.root}>
      <ScrollView
        ref={scroll}
        testID="conversation-scroll"
        contentInsetAdjustmentBehavior="never"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll}
        onScrollBeginDrag={() => {
          dragged.current = true;
          targeted.current = false;
          followingUntil.current = 0;
          follow.current = 'none';
          jumpUntil.current = 0;
        }}
        onContentSizeChange={onContentSizeChange}
        onLayout={(e) => {
          viewport.current = e.nativeEvent.layout.height;
        }}
        scrollEventThrottle={64}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: topInset + phone.conversation.gap, paddingBottom: contentBottom }]}
      >
        <ConversationBody chat={chat} device="phone" setup={setup} onLoadOlder={loadOlder} anchors={anchors} />
      </ScrollView>
      <Fade edge="top" height={topInset + TOP_FADE_EXTRA} solid={0.7} />
      <Fade edge="bottom" height={dockHeight + dockBottom + BOTTOM_FADE_EXTRA} solid={0.55} />
      <View
        pointerEvents="box-none"
        onLayout={(e) => setDockHeight(e.nativeEvent.layout.height)}
        style={[styles.dock, { bottom: dockBottom }]}
      >
        <ConversationNotices chat={chat} />
        <Composer
          value={chat.draft}
          onChangeText={chat.setDraft}
          onSend={() => void chat.sendDraft()}
          onPressPlus={() => chat.openLogCare()}
          sending={chat.sending}
          disabled={!chat.plant || !!chat.rateLimit}
          ready={chat.ready}
          maxLength={chat.maxLength}
          placeholder={`Message ${chat.name}`}
          device="phone"
          testID="composer"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.canvas },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: phone.pageMargin },
  dock: { position: 'absolute', left: phone.pageMargin, right: phone.pageMargin },
});
