import { useEffect } from 'react';

import { useUnreadCount } from '@/data';

import { setAppBadge } from './appBadge';
import { badgeCount, headerStatus } from './unread';

export function useAppBadge(): number {
  const count = badgeCount(useUnreadCount());
  useEffect(() => {
    setAppBadge(count);
  }, [count]);
  useEffect(() => () => setAppBadge(0), []);
  return count;
}

export function useUnreadHeaderStatus(status: string): string {
  return headerStatus(status, useUnreadCount());
}
