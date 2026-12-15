import * as Notifications from 'expo-notifications';
import { AppState, Linking } from 'react-native';

import type { PushRegistration } from '@/data';
import { deviceFlags } from '@/features/shell/deviceFlags';

import { createPermissionStore, iosPermissionState, type NotificationPermissionState } from './permission';

export const permissionStore = createPermissionStore('undetermined');

export async function refreshPermission(): Promise<NotificationPermissionState> {
  try {
    permissionStore.set(iosPermissionState(await Notifications.getPermissionsAsync()));
  } catch {
    permissionStore.set('unsupported');
  }
  return permissionStore.get();
}

export async function requestPermission(): Promise<NotificationPermissionState> {
  try {
    const response = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    permissionStore.set(iosPermissionState(response));
  } catch {
    await refreshPermission();
  }
  return permissionStore.get();
}

export function watchPermission(): () => void {
  const subscription = AppState.addEventListener('change', (next) => {
    if (next === 'active') void refreshPermission();
  });
  return () => subscription.remove();
}

export function openPermissionSettings(): void {
  void Linking.openSettings().catch(() => undefined);
}

export const REGISTERED_TOKEN_KEY = 'olvar.push.ios-token';

export function registrationFromToken(token: unknown): PushRegistration | null {
  if (typeof token !== 'string' || token.trim() === '') return null;
  return { platform: 'ios', token: token.trim().toLowerCase() };
}

export async function currentRegistration(): Promise<PushRegistration | null> {
  try {
    const token = await Notifications.getDevicePushTokenAsync();
    return registrationFromToken(token.data);
  } catch {
    return null;
  }
}

export function rememberRegistration(registration: PushRegistration): void {
  deviceFlags.set(REGISTERED_TOKEN_KEY, registration.token);
}

export async function registeredPushToken(): Promise<string | null> {
  const stored = deviceFlags.get(REGISTERED_TOKEN_KEY);
  if (stored) return stored;
  if (permissionStore.get() !== 'granted') return null;
  return (await currentRegistration())?.token ?? null;
}

export async function forgetRegistration(): Promise<void> {
  deviceFlags.set(REGISTERED_TOKEN_KEY, '');
}

export function pushConfigured(): boolean {
  return true;
}
