export type OlderAnchor = { offset: number; height: number; oldestId: number | undefined };

export function offsetAfterPrepend(anchor: OlderAnchor, height: number, oldestId: number | undefined): number | null {
  if (oldestId === anchor.oldestId) return null;
  return Math.max(0, anchor.offset + height - anchor.height);
}

export function bottomPadding(dockHeight: number, lift: number): number {
  return dockHeight + lift;
}

export const LOAD_OLDER_WITHIN = 160;

export const FOLLOW_WITHIN = 240;

export function isNearEnd(offset: number, viewport: number, content: number, within = FOLLOW_WITHIN): boolean {
  return offset + viewport >= content - within;
}

export const AT_BOTTOM_WITHIN = 24;

export function isAtBottom(offset: number, viewport: number, content: number): boolean {
  return isNearEnd(offset, viewport, content, AT_BOTTOM_WITHIN);
}

export function scrollPosition(input: {
  offset: number;
  viewport: number;
  content: number;
  following: boolean;
  untouched: boolean;
  targeted?: boolean;
}): { follow: boolean; atBottom: boolean } {
  if (input.targeted) {
    const atBottom = isAtBottom(input.offset, input.viewport, input.content);
    return { follow: atBottom, atBottom };
  }
  const settled = input.following || input.untouched;
  return {
    follow: settled || isNearEnd(input.offset, input.viewport, input.content),
    atBottom: settled || isAtBottom(input.offset, input.viewport, input.content),
  };
}

export type FollowMode = 'none' | 'jump' | 'animate';

export function contentSizeScroll(state: { targeted: boolean; follow: FollowMode; seenFirst: boolean; atEnd: boolean }): 'stay' | 'end' | 'follow' {
  if (state.targeted) return 'stay';
  if (state.follow !== 'none') return 'follow';
  return state.seenFirst && state.atEnd ? 'end' : 'stay';
}
