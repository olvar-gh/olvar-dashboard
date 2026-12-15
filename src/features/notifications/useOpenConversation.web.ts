import { usePathname, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { hrefs } from '@/components/shell';
import { requestScrollToMessage } from '@/features/conversation';
import { usePanel } from '@/features/shell';

export function useOpenConversation(): (messageId: number | null) => void {
  const router = useRouter();
  const pathname = usePathname();
  const panel = usePanel();
  const latest = useRef({ pathname, panel });
  useEffect(() => {
    latest.current = { pathname, panel };
  });
  return useCallback(
    (messageId) => {
      const { pathname: path, panel: control } = latest.current;
      if (path !== hrefs.home) router.navigate(hrefs.home);
      else if (control.current) control.close();
      if (messageId != null) requestScrollToMessage(messageId);
    },
    [router],
  );
}
