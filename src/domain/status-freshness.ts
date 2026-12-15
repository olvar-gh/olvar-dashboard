import type { OverallStatus } from './status-style';

export const DEVICE_OFFLINE_S = 180;
export const REFETCH_SLACK_S = 5;
export const STATUS_POLL_MS = 60_000;
export const GATEWAY_STALE_S = 420;
export const GATEWAY_POLL_MS = 60_000;

export const OFFLINE_LABEL = 'Offline';

type Instant = Date | string | null | undefined;

function ms(t: Date | string): number {
  return new Date(t).getTime();
}

export function readingExpiresAt(latestReadingAt: Instant): Date | null {
  return latestReadingAt == null ? null : new Date(ms(latestReadingAt) + DEVICE_OFFLINE_S * 1000);
}

export function isReadingFresh(latestReadingAt: Instant, now: Date): boolean {
  const expires = readingExpiresAt(latestReadingAt);
  return expires != null && now.getTime() <= expires.getTime();
}

export function statusRefetchDelayMs(latestReadingAt: Instant, now: Date): number | null {
  const expires = readingExpiresAt(latestReadingAt);
  if (expires == null) return null;
  const delay = expires.getTime() + REFETCH_SLACK_S * 1000 - now.getTime();
  return delay > 0 ? delay : null;
}

export type CachedStatus = {
  overall: OverallStatus | string;
  overall_label: string;
  summary: string | null;
  latest_reading_at: string | null;
  device_status?: string | null;
};

export type DeviceState = {
  status?: string | null;
  status_changed_at?: string | null;
};

export type DisplayStatus = {
  overall: OverallStatus | string;
  overallLabel: string;
  summary: string | null;
  offline: boolean;
  aged: boolean;
  offlineSince: Date | null;
};

export function offlineSince(status: CachedStatus, device?: DeviceState | null): Date | null {
  if (device?.status === 'offline' && device.status_changed_at) return new Date(device.status_changed_at);
  return status.latest_reading_at ? new Date(status.latest_reading_at) : null;
}

export function displayStatus(status: CachedStatus, now: Date, device?: DeviceState | null): DisplayStatus {
  const aged = status.latest_reading_at != null && !isReadingFresh(status.latest_reading_at, now);
  const offline =
    status.overall === 'offline' || status.device_status === 'offline' || device?.status === 'offline' || aged;
  if (!offline) {
    return {
      overall: status.overall,
      overallLabel: status.overall_label,
      summary: status.summary,
      offline: false,
      aged: false,
      offlineSince: null,
    };
  }
  const serverOffline = status.overall === 'offline';
  return {
    overall: 'offline',
    overallLabel: serverOffline ? status.overall_label : OFFLINE_LABEL,
    summary: serverOffline ? status.summary : OFFLINE_LABEL,
    offline: true,
    aged,
    offlineSince: offlineSince(status, device),
  };
}

export function gatewayAgeS(lastSeenAt: Instant, now: Date): number | null {
  return lastSeenAt == null ? null : Math.max(0, (now.getTime() - ms(lastSeenAt)) / 1000);
}

export function isGatewayStale(lastSeenAt: Instant, now: Date): boolean {
  const age = gatewayAgeS(lastSeenAt, now);
  return age == null || age > GATEWAY_STALE_S;
}
