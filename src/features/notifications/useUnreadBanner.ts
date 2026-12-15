import { useEffect, useRef } from 'react';

import { useChatHistory, useChatUnread } from '@/data';

import { announceBanner, wasAnnounced } from './banner';
import { stillUnread, UNREAD_BANNER_GRACE_MS, unreadCandidate } from './unread';

export function useUnreadBanner(title: string): void {
  const unread = useChatUnread().data;
  const { messages } = useChatHistory();
  const candidate = unreadCandidate(unread, messages);
  const latest = useRef({ unread, title });
  useEffect(() => {
    latest.current = { unread, title };
  });

  const messageId = candidate?.messageId;
  const body = candidate?.body;
  const firstUnreadId = candidate?.firstUnreadId;
  useEffect(() => {
    if (messageId == null || body == null || wasAnnounced(messageId)) return;
    const timer = setTimeout(() => {
      if (!stillUnread(latest.current.unread, messageId)) return;
      announceBanner({ messageId, title: latest.current.title, body, scrollTo: firstUnreadId ?? messageId });
    }, UNREAD_BANNER_GRACE_MS);
    return () => clearTimeout(timer);
  }, [messageId, body, firstUnreadId]);
}
