import { useSyncExternalStore } from 'react';

import type { NotificationPermissionState } from '@/features/settings/agentSettings';

export type { NotificationPermissionState };

type IosStatus = { status: string; granted?: boolean; ios?: { status?: number } | null };

const IOS_AUTHORIZED = new Set([2, 3, 4]);
const IOS_DENIED = 1;

export function iosPermissionState(response: IosStatus): NotificationPermissionState {
  const native = response.ios?.status;
  if (native != null) {
    if (IOS_AUTHORIZED.has(native)) return 'granted';
    return native === IOS_DENIED ? 'denied' : 'undetermined';
  }
  if (response.granted || response.status === 'granted') return 'granted';
  return response.status === 'denied' ? 'denied' : 'undetermined';
}

export type WebNotificationPermission = 'default' | 'granted' | 'denied';

export function webPermissionState(permission: WebNotificationPermission | undefined): NotificationPermissionState {
  switch (permission) {
    case 'granted':
      return 'granted';
    case 'denied':
      return 'denied';
    case 'default':
      return 'undetermined';
    default:
      return 'unsupported';
  }
}

export type PermissionStore = {
  get: () => NotificationPermissionState;
  set: (next: NotificationPermissionState) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createPermissionStore(initial: NotificationPermissionState): PermissionStore {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: (next) => {
      if (next === current) return;
      current = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function usePermissionStore(store: PermissionStore): NotificationPermissionState {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
