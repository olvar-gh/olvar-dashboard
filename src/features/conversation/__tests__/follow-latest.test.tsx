import { renderHook } from '@testing-library/react-native';

import { anchorPage, NEAR_BOTTOM_PX, PAST_END_PX, useFollowLatest, type FollowPage } from '../useFollowLatest';

function fakePage() {
  const page = {
    distance: 0,
    scrolled: [] as string[],
    onScroll: () => {},
    onInput: () => {},
    distanceToEnd: () => page.distance,
    scrollToEnd: (b: string) => page.scrolled.push(b),
    subscribe(onScroll: () => void, onInput: () => void) {
      page.onScroll = onScroll;
      page.onInput = onInput;
      return () => {};
    },
    nextFrame: (fn: () => void) => fn(),
    onResize: () => {},
    observeResize(onResize: () => void) {
      page.onResize = onResize;
      return () => {};
    },
  };
  return page;
}

function render(page: FollowPage) {
  return renderHook(({ k }: { k: string | null }) => useFollowLatest(k, page), { initialProps: { k: 'a' as string | null } });
}

describe('web follow-latest', () => {
  it('never lets the queued first jump to the end override an explicit message target', async () => {
    const page = fakePage();
    const frames: (() => void)[] = [];
    page.nextFrame = (fn: () => void) => frames.push(fn);
    const { result, rerender } = await render(page);
    expect(frames).toHaveLength(1);
    result.current.pin(false);
    frames.splice(0).forEach((fn) => fn());
    expect(page.scrolled).toEqual([]);
    await rerender({ k: 'b' });
    frames.splice(0).forEach((fn) => fn());
    expect(page.scrolled).toEqual([]);
  });

  it('skips the first jump when a target was pinned before the conversation loaded', async () => {
    const page = fakePage();
    const { result, rerender } = await renderHook(
      ({ k }: { k: string | null }) => useFollowLatest(k, page),
      { initialProps: { k: null as string | null } },
    );
    result.current.pin(false);
    await rerender({ k: 'a' });
    expect(page.scrolled).toEqual([]);
  });

  it('follows a long reply when the reader was at the end before it arrived', async () => {
    const page = fakePage();
    const { rerender } = await render(page);
    expect(page.scrolled).toEqual(['auto']);
    page.distance = 0;
    page.onScroll();
    page.distance = NEAR_BOTTOM_PX + 600;
    await rerender({ k: 'b' });
    expect(page.scrolled).toEqual(['auto', 'smooth']);
  });

  it('leaves a reader who scrolled past the end where they are', async () => {
    const page = fakePage();
    const { rerender } = await render(page);
    page.onInput();
    page.distance = -(PAST_END_PX + 1);
    page.onScroll();
    await rerender({ k: 'b' });
    expect(page.scrolled).toEqual(['auto']);
  });

  it('leaves a reader who scrolled up where they are', async () => {
    const page = fakePage();
    const { rerender } = await render(page);
    page.onInput();
    page.distance = NEAR_BOTTOM_PX + 1;
    page.onScroll();
    await rerender({ k: 'b' });
    expect(page.scrolled).toEqual(['auto']);
  });

  it('counts a smooth scroll still on its way to the end as at the end', async () => {
    const page = fakePage();
    const { rerender } = await render(page);
    page.distance = 900;
    page.onScroll();
    await rerender({ k: 'b' });
    expect(page.scrolled).toEqual(['auto', 'smooth']);
  });
});

describe('pinned to the latest message', () => {
  it('stays at the end when the page grows after the first jump', async () => {
    const page = fakePage();
    await render(page);
    page.distance = 60;
    page.onResize();
    expect(page.scrolled).toEqual(['auto', 'auto']);
  });

  it('leaves a reader who scrolled away when the page grows', async () => {
    const page = fakePage();
    await render(page);
    page.onInput();
    page.distance = 400;
    page.onScroll();
    page.onResize();
    expect(page.scrolled).toEqual(['auto']);
  });

  it('reports whether the reader reached the end', async () => {
    const page = fakePage();
    const reached: boolean[] = [];
    await renderHook(() => useFollowLatest('a', page, { onReachedEnd: (atEnd) => reached.push(atEnd) }));
    page.distance = 100;
    page.onScroll();
    page.distance = 10;
    page.onScroll();
    expect(reached).toEqual([true, false, true]);
  });

  it('jumps instead of scrolling smoothly with reduced motion', async () => {
    const page = fakePage();
    const { rerender } = await renderHook(({ k }: { k: string }) => useFollowLatest(k, page, { reduced: true }), { initialProps: { k: 'a' } });
    await rerender({ k: 'b' });
    expect(page.scrolled).toEqual(['auto', 'auto']);
  });
});

describe('an explicit message target', () => {
  it('owns the scroll position until the reader scrolls: no queued jump, no resize jump, no follow on a new message', async () => {
    const page = fakePage();
    const frames: (() => void)[] = [];
    page.nextFrame = (fn: () => void) => frames.push(fn);
    const { result, rerender } = await renderHook(
      ({ k }: { k: string | null }) => useFollowLatest(k, page),
      { initialProps: { k: null as string | null } },
    );
    result.current.claim();
    await rerender({ k: 'a' });
    frames.splice(0).forEach((fn) => fn());
    page.distance = 10;
    page.onScroll();
    page.distance = 85;
    page.onResize();
    result.current.pin(false);
    page.onScroll();
    page.onResize();
    await rerender({ k: 'b' });
    frames.splice(0).forEach((fn) => fn());
    expect(page.scrolled).toEqual([]);
    page.onInput();
    page.distance = 0;
    page.onScroll();
    await rerender({ k: 'c' });
    frames.splice(0).forEach((fn) => fn());
    expect(page.scrolled).toEqual(['smooth']);
  });

  it('reports the end only within the at-end threshold while a target is held', async () => {
    const page = fakePage();
    const reached: boolean[] = [];
    const { result } = await renderHook(() => useFollowLatest('a', page, { onReachedEnd: (atEnd) => reached.push(atEnd) }));
    reached.length = 0;
    result.current.pin(false);
    page.distance = 85;
    page.onScroll();
    expect(reached).toEqual([false, false]);
    expect(result.current.atEnd.current).toBe(false);
  });

  it('resumes following when the target lands at the real end of the conversation', async () => {
    const page = fakePage();
    const { result, rerender } = await render(page);
    result.current.claim();
    result.current.pin(true);
    await rerender({ k: 'b' });
    page.distance = 60;
    page.onResize();
    expect(page.scrolled).toEqual(['auto', 'smooth', 'auto']);
  });
});

describe('the end of the conversation', () => {
  const g = globalThis as unknown as { document?: unknown; window: Record<string, unknown> };
  const saved = { document: g.document, innerHeight: g.window.innerHeight, scrollY: g.window.scrollY, scrollTo: g.window.scrollTo };
  afterEach(() => {
    g.document = saved.document;
    Object.assign(g.window, { innerHeight: saved.innerHeight, scrollY: saved.scrollY, scrollTo: saved.scrollTo });
  });

  it('measures and scrolls to the anchor above a bottom inset', () => {
    g.document = { getElementById: (id: string) => (id === 'conversation-end' ? { getBoundingClientRect: () => ({ bottom: 1300 }) } : null) };
    const scrollTo = jest.fn();
    Object.assign(g.window, { innerHeight: 450, scrollY: 200, scrollTo });
    const page = anchorPage('conversation-end', 96);
    expect(page.distanceToEnd()).toBe(1300 - (450 - 96));
    page.scrollToEnd('auto');
    expect(scrollTo).toHaveBeenCalledWith({ top: 200 + 946, behavior: 'auto' });
  });
});
