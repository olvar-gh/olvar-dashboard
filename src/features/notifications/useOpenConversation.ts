import { usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { hrefs } from '@/components/shell';
import { requestScrollToMessage } from '@/features/conversation';

export function useOpenConversation(): (messageId: number | null) => void {
  const router = useRouter();
  const pathname = usePathname();
  const current = useRef(pathname);
  useEffect(() => {
    current.current = pathname;
  });
  return useCallback(
    (messageId) => {
      if (current.current !== hrefs.home) {
        if (router.canGoBack()) router.dismissTo(hrefs.home);
        else router.replace(hrefs.home);
      }
      if (messageId != null) requestScrollToMessage(messageId);
    },
    [router],
  );
}
