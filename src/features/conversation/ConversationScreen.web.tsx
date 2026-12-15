import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type NativeSyntheticEvent, type ViewStyle } from 'react-native';

import { Composer } from '@/components/agent';
import { useReduceMotion } from '@/components/motion';
import { agentLayout, colors } from '@/theme';

import { ConversationBody } from './ConversationBody';
import { ConversationNotices } from './ConversationNotices';
import { Fade } from './Fade';
import { messageAnchorId, useMessageAnchors, useMessageScrollTarget } from './messageScroll';
import { isSendKey, type ComposerKey } from './model';
import { LOAD_OLDER_WITHIN } from './scroll';
import { stickyTopClearance } from './stickyClearance';
import type { ConversationScreenProps } from './types';
import { useConversation } from './useConversation';
import { anchorPage, AT_END_PX, useFollowLatest } from './useFollowLatest';

export const CONVERSATION_END_ID = 'conversation-end';

const sticky = 'sticky' as ViewStyle['position'];
const lg = agentLayout.lg;
const COLUMN_PADDING_X = lg.composer.x - lg.conversation.x;
const DESKTOP_BOTTOM = 32;
const PHONE_BOTTOM = agentLayout.iphone.pageMargin;
const BOTTOM_FADE = 40;
const TOP_FADE = 24;
const PHONE_HEADER_CLEARANCE = agentLayout.iphone.widgetRow.y + agentLayout.iphone.widgetRow.height + 8;
const MESSAGE_TOP_GAP = 16;

type ScrollAnchor = { y: number; height: number; oldestId: number | undefined };

function documentHeight() {
  return document.documentElement.scrollHeight;
}

function useOlderPages(chat: ReturnType<typeof useConversation>) {
  const anchor = useRef<ScrollAnchor | null>(null);
  const touched = useRef(false);
  const oldestId = chat.messages[0]?.id;
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = chat.history;

  const loadOlder = useCallback((): Promise<unknown> => {
    if (!hasNextPage || isFetchingNextPage) return Promise.resolve();
    anchor.current = { y: window.scrollY, height: documentHeight(), oldestId };
    return fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, oldestId]);

  useEffect(() => {
    const input = () => {
      touched.current = true;
    };
    const scroll = () => {
      if (touched.current && window.scrollY < LOAD_OLDER_WITHIN) loadOlder();
    };
    window.addEventListener('wheel', input, { passive: true });
    window.addEventListener('touchstart', input, { passive: true });
    window.addEventListener('keydown', input, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', input);
      window.removeEventListener('touchstart', input);
      window.removeEventListener('keydown', input);
      window.removeEventListener('scroll', scroll);
    };
  }, [loadOlder]);

  useLayoutEffect(() => {
    const from = anchor.current;
    if (!from || from.oldestId === oldestId) return;
    anchor.current = null;
    window.scrollTo({ top: Math.max(0, from.y + documentHeight() - from.height), behavior: 'auto' });
  }, [oldestId]);

  return loadOlder;
}

export function ConversationScreen({ layout, setup }: ConversationScreenProps) {
  const reduced = useReduceMotion();
  const desktop = layout === 'desktop';
  const [atEnd, setAtEnd] = useState(true);
  const chat = useConversation({ atEnd });
  const page = useMemo(() => anchorPage(CONVERSATION_END_ID, 0), []);
  const lastKey = chat.ready
    ? `${chat.messages.at(-1)?.id ?? 'none'}:${chat.pending ?? ''}:${chat.typing}:${chat.failed.length}:${chat.suggestions?.messageId ?? ''}`
    : null;
  const follow = useFollowLatest(lastKey, page, { reduced, onReachedEnd: setAtEnd });
  const loadOlder = useOlderPages(chat);
  const anchors = useMessageAnchors();

  const scrollToMessage = (messageId: number) => {
    const element = document.getElementById(messageAnchorId(messageId));
    if (!element) return false;
    const clearance = stickyTopClearance(document, MESSAGE_TOP_GAP, desktop ? lg.dividerY + MESSAGE_TOP_GAP : PHONE_HEADER_CLEARANCE);
    const end = window.scrollY + Math.max(0, page.distanceToEnd());
    const top = Math.min(end, Math.max(0, window.scrollY + element.getBoundingClientRect().top - clearance));
    follow.pin(end - top <= AT_END_PX);
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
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
    onRequest: follow.claim,
    onUnresolved: () => {
      follow.pin(true);
      page.scrollToEnd(reduced ? 'auto' : 'smooth');
    },
  });

  const onKeyPress = (e: NativeSyntheticEvent<ComposerKey & { preventDefault?: () => void }>) => {
    if (!isSendKey(e.nativeEvent)) return;
    e.preventDefault();
    void chat.sendDraft();
  };

  return (
    <View testID="conversation-screen" style={styles.root}>
      {desktop ? (
        <View pointerEvents="none" style={[styles.topFade, { top: lg.dividerY + 1 }]}>
          <Fade edge="top" height={TOP_FADE} solid={0} />
        </View>
      ) : null}
      <View style={[styles.list, { paddingHorizontal: desktop ? COLUMN_PADDING_X : PHONE_BOTTOM }]}>
        <ConversationBody chat={chat} device={layout} setup={setup} onLoadOlder={loadOlder} anchors={anchors} />
      </View>
      <View
        style={[
          styles.dock,
          { paddingHorizontal: desktop ? COLUMN_PADDING_X : PHONE_BOTTOM, paddingBottom: desktop ? DESKTOP_BOTTOM : PHONE_BOTTOM },
        ]}
      >
        <Fade edge="bottom" height={BOTTOM_FADE} solid={0} style={styles.dockFade} />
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
          device={layout}
          inputProps={{ onKeyPress }}
          testID="composer"
        />
      </View>
      <View nativeID={CONVERSATION_END_ID} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1 },
  topFade: { position: sticky, height: 0, zIndex: 2, overflow: 'visible' },
  list: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: lg.conversation.paddingY, paddingBottom: 14 },
  dock: { position: sticky, bottom: 0, zIndex: 2, paddingTop: 8, backgroundColor: colors.bg.canvas },
  dockFade: { top: -BOTTOM_FADE, bottom: undefined },
});
