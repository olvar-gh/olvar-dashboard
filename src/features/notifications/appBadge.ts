import { setBadgeCountAsync } from 'expo-notifications';

export function setAppBadge(count: number): void {
  void setBadgeCountAsync(count).catch(() => undefined);
}
