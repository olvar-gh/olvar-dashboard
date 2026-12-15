import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useChatUnread, useMarkChatRead } from '@/data';
import { motion } from '@/theme';

export type UnreadDividerState = { firstId: number; count: number; read: boolean };

type Options = {
  ready: boolean;
  atEnd: boolean;
  visible: boolean;
  lastMessageId: number | null;
  oldestMessageId: number | null;
  hasOlder: boolean;
  loadOlder: () => void;
};

type Unread = { unread_count: number; first_unread_id: number | null };

export function useAppActive(): boolean {
  const [state, setState] = useState<AppStateStatus | null>(() => (AppState.currentState as AppStateStatus | null | undefined) ?? null);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', setState);
    return () => subscription.remove();
  }, []);
  return state !== 'background' && state !== 'inactive';
}

export function dividerFor(unread: Unread | undefined, readThrough: number | null): UnreadDividerState | null {
  if (!unread || unread.unread_count <= 0 || unread.first_unread_id == null) return null;
  if (readThrough != null && unread.first_unread_id <= readThrough) return null;
  return { firstId: unread.first_unread_id, count: unread.unread_count, read: false };
}

export function boundaryLoaded(divider: UnreadDividerState | null, oldestMessageId: number | null, hasOlder: boolean): boolean {
  if (!divider || divider.read || !hasOlder) return true;
  return oldestMessageId != null && oldestMessageId <= divider.firstId;
}

export const MARK_READ_RETRY_MS = [2_000, 4_000, 8_000, 16_000, 30_000] as const;

export function markReadRetryDelay(failures: number): number {
  return MARK_READ_RETRY_MS[Math.min(Math.max(failures, 1), MARK_READ_RETRY_MS.length) - 1];
}

function sameDivider(a: UnreadDividerState | null, b: UnreadDividerState) {
  return !!a && !a.read && a.firstId === b.firstId && a.count === b.count;
}

export function useUnreadDivider({ ready, atEnd, visible, lastMessageId, oldestMessageId, hasOlder, loadOlder }: Options) {
  const unread = useChatUnread().data;
  const mark = useMarkChatRead();
  const markRef = useRef(mark.mutateAsync);
  useEffect(() => {
    markRef.current = mark.mutateAsync;
  });
  const [divider, setDivider] = useState<UnreadDividerState | null>(null);
  const [taken, setTaken] = useState(false);
  const [readThrough, setReadThrough] = useState<number | null>(null);
  const marked = useRef<number | null>(null);
  const [failures, setFailures] = useState(0);
  const active = atEnd && visible;
  if (!active && failures > 0) setFailures(0);

  if (!taken && ready && unread) {
    setTaken(true);
    setDivider(dividerFor(unread, readThrough));
  }

  if (taken && !active) {
    const next = dividerFor(unread, readThrough);
    if (next && !sameDivider(divider, next)) setDivider(next);
  }

  const markRead = useCallback((messageId: number) => {
    marked.current = messageId;
    return markRef.current(messageId).then(
      () => {
        setReadThrough((r) => Math.max(r ?? 0, messageId));
        setFailures(0);
        return true;
      },
      () => {
        marked.current = null;
        setFailures((f) => f + 1);
        return false;
      },
    );
  }, []);

  const waiting = !!divider && !divider.read;
  const loaded = boundaryLoaded(divider, oldestMessageId, hasOlder);
  useEffect(() => {
    if (!loaded) loadOlder();
  }, [loaded, oldestMessageId, loadOlder]);

  useEffect(() => {
    if (!waiting || !loaded || !active || lastMessageId == null) return;
    const delay = failures === 0 ? motion.delay.unreadHold : markReadRetryDelay(failures);
    const timer = setTimeout(() => {
      void markRead(lastMessageId).then((ok) => {
        if (ok) setDivider((d) => (d ? { ...d, read: true } : d));
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [waiting, loaded, active, lastMessageId, markRead, failures]);

  const liveUnread = (unread?.unread_count ?? 0) > 0;
  useEffect(() => {
    if (!taken || waiting || !active || !liveUnread || lastMessageId == null) return;
    if (marked.current != null && marked.current >= lastMessageId) return;
    if (failures === 0) {
      void markRead(lastMessageId);
      return;
    }
    const timer = setTimeout(() => void markRead(lastMessageId), markReadRetryDelay(failures));
    return () => clearTimeout(timer);
  }, [taken, waiting, active, liveUnread, lastMessageId, markRead, failures]);

  const onHidden = useCallback(() => setDivider((d) => (d && d.read ? null : d)), []);
  return { divider, onHidden };
}
