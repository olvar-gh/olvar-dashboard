type BadgeNavigator = { setAppBadge?: (count?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

export function setAppBadge(count: number): void {
  const badge = (typeof navigator === 'undefined' ? undefined : navigator) as BadgeNavigator | undefined;
  const pending = count > 0 ? badge?.setAppBadge?.(count) : badge?.clearAppBadge?.();
  void pending?.catch(() => undefined);
}
