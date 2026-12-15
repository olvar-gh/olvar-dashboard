import type { PushRegistration } from '@/data';

import { applicationServerKey, SERVICE_WORKER_URL, vapidPublicKey } from './config';
import { createPermissionStore, webPermissionState, type NotificationPermissionState } from './permission';

type BrowserNotification = { permission: 'default' | 'granted' | 'denied'; requestPermission: () => Promise<'default' | 'granted' | 'denied'> };

function browserNotification(): BrowserNotification | undefined {
  return (globalThis as { Notification?: BrowserNotification }).Notification;
}

function serviceWorkers(): ServiceWorkerContainer | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.serviceWorker;
}

export function notificationsSupported(): boolean {
  return !!browserNotification() && !!serviceWorkers();
}

function readPermission(): NotificationPermissionState {
  const api = browserNotification();
  return notificationsSupported() ? webPermissionState(api?.permission) : 'unsupported';
}

export const permissionStore = createPermissionStore(readPermission());

export async function refreshPermission(): Promise<NotificationPermissionState> {
  permissionStore.set(readPermission());
  return permissionStore.get();
}

export async function requestPermission(): Promise<NotificationPermissionState> {
  const api = browserNotification();
  if (!api || !notificationsSupported()) {
    permissionStore.set('unsupported');
    return 'unsupported';
  }
  try {
    permissionStore.set(webPermissionState(await api.requestPermission()));
  } catch {
    permissionStore.set(readPermission());
  }
  return permissionStore.get();
}

export function openPermissionSettings(): void {
  void requestPermission();
}

export function watchPermission(): () => void {
  const permissions = typeof navigator === 'undefined' ? undefined : navigator.permissions;
  let status: PermissionStatus | null = null;
  let stopped = false;
  const onChange = () => void refreshPermission();
  permissions
    ?.query({ name: 'notifications' })
    .then((result) => {
      if (stopped) return;
      status = result;
      result.addEventListener('change', onChange);
    })
    .catch(() => undefined);
  return () => {
    stopped = true;
    status?.removeEventListener('change', onChange);
  };
}

export async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  const container = serviceWorkers();
  if (!container) return null;
  try {
    return (await container.getRegistration(SERVICE_WORKER_URL)) ?? (await container.register(SERVICE_WORKER_URL));
  } catch {
    return null;
  }
}

export function pushConfigured(): boolean {
  return vapidPublicKey() !== null;
}

export function registrationFromSubscription(subscription: PushSubscriptionJSON | null | undefined): PushRegistration | null {
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (!endpoint || !p256dh || !auth) return null;
  return { platform: 'web', token: endpoint, keys: { p256dh, auth } };
}

async function subscription(create: boolean): Promise<PushSubscription | null> {
  const manager = (await serviceWorkerRegistration())?.pushManager;
  if (!manager) return null;
  const existing = await manager.getSubscription();
  if (existing || !create) return existing;
  const key = vapidPublicKey();
  if (!key || readPermission() !== 'granted') return null;
  return manager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(key) });
}

export async function currentRegistration(): Promise<PushRegistration | null> {
  try {
    return registrationFromSubscription((await subscription(true))?.toJSON());
  } catch {
    return null;
  }
}

let registeredEndpoint: string | null = null;

export function rememberRegistration(registration: PushRegistration): void {
  registeredEndpoint = registration.token;
}

export async function registeredPushToken(): Promise<string | null> {
  try {
    return (await subscription(false))?.endpoint ?? registeredEndpoint;
  } catch {
    return registeredEndpoint;
  }
}

export async function forgetRegistration(): Promise<void> {
  registeredEndpoint = null;
  try {
    await (await subscription(false))?.unsubscribe();
  } catch {
    return;
  }
}
