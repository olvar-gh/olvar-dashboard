import { useMemo } from 'react';

import type { NotificationPermission } from '@/features/settings/agentSettings';

import { usePermissionStore } from './permission';
import { openPermissionSettings, permissionStore, requestPermission } from './system';
import { usePermissionWatch } from './usePermissionWatch';

export function useNotificationPermission(): NotificationPermission {
  const state = usePermissionStore(permissionStore);
  usePermissionWatch();
  return useMemo(
    () => ({ state, request: requestPermission, openSystemSettings: openPermissionSettings }),
    [state],
  );
}
