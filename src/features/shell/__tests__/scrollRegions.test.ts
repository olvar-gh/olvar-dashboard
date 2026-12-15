import { SCROLL_REGION_ATTRIBUTE, scrollRegionFocusCss, scrollsWithKeyboard, syncScrollRegions, type RegionCandidate } from '../scrollRegions';

type FakeElement = RegionCandidate & { attributes: Map<string, string>; overflowY: string; hidden: boolean };

function element(box: { scrollHeight: number; clientHeight: number }, overflowY = 'auto', hidden = false): FakeElement {
  const attributes = new Map<string, string>();
  return {
    ...box,
    scrollWidth: 100,
    clientWidth: 100,
    overflowY,
    hidden,
    attributes,
    hasAttribute: (name) => attributes.has(name),
    setAttribute: (name, value) => void attributes.set(name, value),
    removeAttribute: (name) => void attributes.delete(name),
    closest: () => (hidden ? {} : null),
  };
}

function sync(elements: FakeElement[]) {
  return syncScrollRegions({ querySelectorAll: () => elements }, 'panel-title', (el) => ({ overflowX: 'hidden', overflowY: el.overflowY }));
}

describe('panel scroll regions', () => {
  it('makes an overflowing panel body a named tab stop', () => {
    const body = element({ scrollHeight: 1497, clientHeight: 874 });
    const { regions } = sync([body]);
    expect(regions).toEqual([body]);
    expect(Object.fromEntries(body.attributes)).toEqual({
      [SCROLL_REGION_ATTRIBUTE]: '',
      tabindex: '0',
      role: 'region',
      'aria-labelledby': 'panel-title',
    });
  });

  it('counts a 5 px overflow, as the Mood drawer has at 1512 wide', () => {
    expect(scrollsWithKeyboard({ scrollHeight: 987, clientHeight: 982, scrollWidth: 0, clientWidth: 0 }, { overflowX: 'hidden', overflowY: 'auto' })).toBe(true);
    expect(scrollsWithKeyboard({ scrollHeight: 983, clientHeight: 982, scrollWidth: 0, clientWidth: 0 }, { overflowX: 'hidden', overflowY: 'auto' })).toBe(false);
  });

  it('is not a tab stop when the body fits, when it does not scroll, or when it sits in a leaving layer', () => {
    const fits = element({ scrollHeight: 400, clientHeight: 400 });
    const clipped = element({ scrollHeight: 900, clientHeight: 400 }, 'hidden');
    const leaving = element({ scrollHeight: 900, clientHeight: 400 }, 'auto', true);
    const { regions, scrollers } = sync([fits, clipped, leaving]);
    expect(regions).toEqual([]);
    expect(scrollers).toEqual([fits, leaving]);
    for (const el of [fits, clipped, leaving]) expect(el.attributes.size).toBe(0);
  });

  it('stops being a tab stop when the content shrinks to fit', () => {
    const body = element({ scrollHeight: 900, clientHeight: 400 });
    sync([body]);
    body.scrollHeight = 400;
    sync([body]);
    expect(body.attributes.size).toBe(0);
  });

  it('shows the 2 px sage ring for keyboard focus only, inset so the drawer edge does not clip it', () => {
    const css = scrollRegionFocusCss('#7d8a64');
    expect(css).toContain(`[${SCROLL_REGION_ATTRIBUTE}]:focus-visible { outline: 2px solid #7d8a64; outline-offset: -2px; }`);
    expect(css).toContain(`[${SCROLL_REGION_ATTRIBUTE}]:focus { outline: none; }`);
  });
});
