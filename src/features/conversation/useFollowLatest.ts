import { useEffect, useMemo, useRef } from 'react';

export const NEAR_BOTTOM_PX = 240;
export const PAST_END_PX = 16;
export const AT_END_PX = 24;

export type FollowPage = {
  distanceToEnd(): number;
  scrollToEnd(behavior: 'auto' | 'smooth'): void;
  subscribe(onScroll: () => void, onUserInput: () => void): () => void;
  nextFrame(fn: () => void): void;
  observeResize?(onResize: () => void): () => void;
};

export function anchorPage(anchorId: string, bottomInset: number): FollowPage {
  if (typeof document === 'undefined') return noPage;
  const distanceToEnd = () => {
    const anchor = document.getElementById(anchorId);
    return anchor ? anchor.getBoundingClientRect().bottom - (window.innerHeight - bottomInset) : 0;
  };
  return {
    distanceToEnd,
    scrollToEnd: (behavior) => window.scrollTo({ top: window.scrollY + distanceToEnd(), behavior }),
    subscribe: browserEvents,
    nextFrame: (fn) => requestAnimationFrame(fn),
    observeResize: (onResize) => {
      if (typeof ResizeObserver === 'undefined') return () => {};
      const observer = new ResizeObserver(onResize);
      observer.observe(document.body);
      return () => observer.disconnect();
    },
  };
}

const noPage: FollowPage = { distanceToEnd: () => 0, scrollToEnd: () => {}, subscribe: () => () => {}, nextFrame: () => {} };

function browserEvents(onScroll: () => void, onUserInput: () => void) {
  const input = ['wheel', 'touchstart', 'keydown'] as const;
  window.addEventListener('scroll', onScroll, { passive: true });
  input.forEach((t) => window.addEventListener(t, onUserInput, { passive: true }));
  return () => {
    window.removeEventListener('scroll', onScroll);
    input.forEach((t) => window.removeEventListener(t, onUserInput));
  };
}

export type FollowOptions = {
  reduced?: boolean;
  onReachedEnd?: (atEnd: boolean) => void;
};

export function useFollowLatest(lastKey: string | null, page: FollowPage, { reduced = false, onReachedEnd }: FollowOptions = {}) {
  const seen = useRef<string | null>(null);
  const atEnd = useRef(true);
  const following = useRef(false);
  const pinned = useRef(true);
  const targeted = useRef(false);
  const generation = useRef(0);
  const reached = useRef(onReachedEnd);
  useEffect(() => {
    reached.current = onReachedEnd;
  });

  useEffect(() => {
    return page.subscribe(
      () => {
        const distance = page.distanceToEnd();
        const end = distance <= AT_END_PX;
        if (targeted.current) {
          atEnd.current = end;
          pinned.current = end;
          reached.current?.(end);
          return;
        }
        const near = distance >= -PAST_END_PX && distance <= NEAR_BOTTOM_PX;
        if (following.current && distance <= 1) following.current = false;
        atEnd.current = following.current || near;
        pinned.current = following.current || end;
        reached.current?.(end);
      },
      () => {
        following.current = false;
        targeted.current = false;
      },
    );
  }, [page]);

  useEffect(() => {
    return page.observeResize?.(() => {
      if (targeted.current || !pinned.current || page.distanceToEnd() <= 1) return;
      following.current = false;
      page.scrollToEnd('auto');
    });
  }, [page]);

  useEffect(() => {
    if (lastKey == null) return;
    const first = seen.current == null;
    seen.current = lastKey;
    if (targeted.current) return;
    if (!first && !atEnd.current) return;
    following.current = true;
    atEnd.current = true;
    pinned.current = true;
    const queued = ++generation.current;
    page.nextFrame(() => {
      if (queued !== generation.current || targeted.current) return;
      page.scrollToEnd(first || reduced ? 'auto' : 'smooth');
      reached.current?.(true);
    });
  }, [lastKey, page, reduced]);

  return useMemo(() => {
    const hold = (onEnd: boolean) => {
      generation.current++;
      targeted.current = !onEnd;
      following.current = false;
      atEnd.current = onEnd;
      pinned.current = onEnd;
      reached.current?.(onEnd);
    };
    return {
      atEnd,
      claim: () => hold(false),
      pin: hold,
    };
  }, []);
}
