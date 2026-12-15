import { useEffect, useSyncExternalStore } from 'react';

export type Banner = {
  key: string;
  messageId: number | null;
  title: string;
  body: string;
  scrollTo: number | null;
};

type BannerState = { banner: Banner | null };

const announced = new Set<number>();
let state: BannerState = { banner: null };
const listeners = new Set<() => void>();
let sequence = 0;

function emit(next: BannerState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export type BannerInput = Omit<Banner, 'key'>;

export function announceBanner(input: BannerInput): boolean {
  if (input.messageId != null) {
    if (announced.has(input.messageId)) return false;
    announced.add(input.messageId);
  }
  const key = state.banner?.key ?? `banner-${++sequence}`;
  emit({ banner: { ...input, key } });
  return true;
}

export function wasAnnounced(messageId: number): boolean {
  return announced.has(messageId);
}

export function dismissBanner(): void {
  if (state.banner) emit({ banner: null });
}

export function resetBanners(): void {
  announced.clear();
  sequence = 0;
  emit({ banner: null });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const read = () => state.banner;

export function useBanner(): Banner | null {
  return useSyncExternalStore(subscribe, read, read);
}

export function bannerTarget(banner: Banner, firstUnreadId: number | null | undefined): number | null {
  if (banner.messageId == null) return banner.scrollTo;
  return firstUnreadId ?? banner.scrollTo;
}

export function useBannerScope(scope: string | null | undefined): void {
  useEffect(() => {
    resetBanners();
    return resetBanners;
  }, [scope]);
}

export function ownsPayload(payload: { plant_id: string }, plantId: string | null | undefined): boolean {
  return !!plantId && payload.plant_id === plantId;
}
