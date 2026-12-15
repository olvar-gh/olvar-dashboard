import type { Href } from 'expo-router';
import { Platform } from 'react-native';

export const hrefs = {
  home: '/',
  signIn: '/sign-in',
  settings: '/settings',
  account: '/settings/account',
  devices: '/settings/devices',
  checkIns: '/settings/check-ins',
  notifications: '/settings/notifications',
  calibrate: '/calibrate',
  profile: '/profile',
  scenarios: '/scenarios',
} as const satisfies Record<string, Href>;

const UNSAFE_CHARS = /[\\\u0000-\u001f\u007f]/;
const DOT_SEGMENT = /(^|\/)(\.|%2e){1,2}(?=\/|$)/i;

function webOrigin(): string | undefined {
  if (Platform.OS !== 'web') return undefined;
  return (globalThis as { location?: { origin?: string } }).location?.origin;
}

export function safeNext(next: unknown, origin: string | undefined = webOrigin()): Href {
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) return hrefs.home;
  const pathname = next.split(/[?#]/)[0];
  if (UNSAFE_CHARS.test(next) || DOT_SEGMENT.test(pathname)) return hrefs.home;
  if (origin) {
    try {
      if (new URL(next, origin).origin !== origin) return hrefs.home;
    } catch {
      return hrefs.home;
    }
  }
  if (pathname === hrefs.signIn || pathname.startsWith(`${hrefs.signIn}/`)) return hrefs.home;
  return next as Href;
}

export type RouteParams = Record<string, string | string[] | undefined>;

export const RETURN_PARAMS = ['panel', 'message'] as const;

export function signInReturnPath(pathname: string, params: RouteParams): string | null {
  const pairs = RETURN_PARAMS.flatMap((key) => {
    const value = params[key];
    if (value == null) return [];
    return (Array.isArray(value) ? value : [value]).map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(item)}`);
  });
  const search = pairs.join('&');
  if (pathname === hrefs.home && !search) return null;
  return search ? `${pathname}?${search}` : pathname;
}
