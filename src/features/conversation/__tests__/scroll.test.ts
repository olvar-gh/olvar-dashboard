import { bottomPadding, contentSizeScroll, isAtBottom, isNearEnd, offsetAfterPrepend, scrollPosition } from '../scroll';

describe('conversation scrolling', () => {
  const anchor = { offset: 40, height: 2000, oldestId: 51 };

  it('waits for the older page before moving the reader', () => {
    expect(offsetAfterPrepend(anchor, 2030, 51)).toBeNull();
  });

  it('keeps the same message on screen once older rows are prepended', () => {
    expect(offsetAfterPrepend(anchor, 3200, 1)).toBe(1240);
  });

  it('pads the end by the keyboard the composer is lifted over', () => {
    expect(bottomPadding(120, 0)).toBe(120);
    expect(bottomPadding(120, 253)).toBe(373);
  });

  it('counts a reader within 240 px of the end as at the end', () => {
    expect(isNearEnd(1000, 700, 1900)).toBe(true);
    expect(isNearEnd(900, 700, 1900)).toBe(false);
  });

  it('keeps following within 240 px but counts only the last 24 px as read at the bottom', () => {
    expect(isAtBottom(1180, 700, 1900)).toBe(true);
    expect(isAtBottom(1020, 700, 1900)).toBe(false);
    const dragged = { viewport: 700, content: 1900, following: false, untouched: false };
    expect(scrollPosition({ ...dragged, offset: 1020 })).toEqual({ follow: true, atBottom: false });
    expect(scrollPosition({ ...dragged, offset: 1200 })).toEqual({ follow: true, atBottom: true });
    expect(scrollPosition({ ...dragged, offset: 600 })).toEqual({ follow: false, atBottom: false });
    expect(scrollPosition({ ...dragged, offset: 600, untouched: true })).toEqual({ follow: true, atBottom: true });
  });

  it('derives the end from the real offset while a message target is held, ignoring follow and untouched', () => {
    const held = { viewport: 700, content: 1900, following: true, untouched: true, targeted: true };
    expect(scrollPosition({ ...held, offset: 1020 })).toEqual({ follow: false, atBottom: false });
    expect(scrollPosition({ ...held, offset: 1190 })).toEqual({ follow: true, atBottom: true });
  });

  it('never moves a reader held at a message target when the content size changes', () => {
    expect(contentSizeScroll({ targeted: true, follow: 'jump', seenFirst: true, atEnd: true })).toBe('stay');
    expect(contentSizeScroll({ targeted: true, follow: 'none', seenFirst: true, atEnd: true })).toBe('stay');
    expect(contentSizeScroll({ targeted: false, follow: 'none', seenFirst: true, atEnd: true })).toBe('end');
    expect(contentSizeScroll({ targeted: false, follow: 'none', seenFirst: true, atEnd: false })).toBe('stay');
    expect(contentSizeScroll({ targeted: false, follow: 'animate', seenFirst: true, atEnd: false })).toBe('follow');
  });
});
