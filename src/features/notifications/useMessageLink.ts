import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { MESSAGE_QUERY_KEY, messageIdFromParam } from './config';

export function useMessageLink(openConversation: (messageId: number | null) => void): void {
  const router = useRouter();
  const messageId = messageIdFromParam(useGlobalSearchParams()[MESSAGE_QUERY_KEY]);
  const open = useRef(openConversation);
  useEffect(() => {
    open.current = openConversation;
  });
  useEffect(() => {
    if (messageId == null) return;
    router.setParams({ [MESSAGE_QUERY_KEY]: undefined });
    open.current(messageId);
  }, [messageId, router]);
}
