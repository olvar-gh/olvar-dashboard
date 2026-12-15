export const SCROLL_REGION_ATTRIBUTE = 'data-panel-scroll-region';

const SCROLLING_OVERFLOW = new Set(['auto', 'scroll']);
const OVERFLOW_TOLERANCE_PX = 1;
const OUTSIDE_THE_TAB_ORDER = '[inert], [aria-hidden="true"]';

export type ScrollBox = {
  scrollHeight: number;
  clientHeight: number;
  scrollWidth: number;
  clientWidth: number;
};

export type Overflow = { overflowX: string; overflowY: string };

export type RegionCandidate = ScrollBox & {
  hasAttribute: (name: string) => boolean;
  setAttribute: (name: string, value: string) => void;
  removeAttribute: (name: string) => void;
  closest: (selector: string) => unknown;
};

export type RegionContainer<T extends RegionCandidate> = {
  querySelectorAll: (selector: string) => ArrayLike<T>;
};

export function scrollsOnSomeAxis(overflow: Overflow): boolean {
  return SCROLLING_OVERFLOW.has(overflow.overflowX) || SCROLLING_OVERFLOW.has(overflow.overflowY);
}

export function scrollsWithKeyboard(box: ScrollBox, overflow: Overflow): boolean {
  const vertical = SCROLLING_OVERFLOW.has(overflow.overflowY) && box.scrollHeight - box.clientHeight > OVERFLOW_TOLERANCE_PX;
  const horizontal = SCROLLING_OVERFLOW.has(overflow.overflowX) && box.scrollWidth - box.clientWidth > OVERFLOW_TOLERANCE_PX;
  return vertical || horizontal;
}

function markRegion(element: RegionCandidate, labelledBy: string): void {
  element.setAttribute(SCROLL_REGION_ATTRIBUTE, '');
  element.setAttribute('tabindex', '0');
  element.setAttribute('role', 'region');
  element.setAttribute('aria-labelledby', labelledBy);
}

function unmarkRegion(element: RegionCandidate): void {
  element.removeAttribute(SCROLL_REGION_ATTRIBUTE);
  element.removeAttribute('tabindex');
  element.removeAttribute('role');
  element.removeAttribute('aria-labelledby');
}

export function syncScrollRegions<T extends RegionCandidate>(
  container: RegionContainer<T>,
  labelledBy: string,
  overflowOf: (element: T) => Overflow,
): { regions: T[]; scrollers: T[] } {
  const regions: T[] = [];
  const scrollers: T[] = [];
  for (const element of Array.from(container.querySelectorAll('div'))) {
    const overflow = overflowOf(element);
    if (scrollsOnSomeAxis(overflow)) scrollers.push(element);
    const region = !element.closest(OUTSIDE_THE_TAB_ORDER) && scrollsWithKeyboard(element, overflow);
    if (region) {
      markRegion(element, labelledBy);
      regions.push(element);
    } else if (element.hasAttribute(SCROLL_REGION_ATTRIBUTE)) {
      unmarkRegion(element);
    }
  }
  return { regions, scrollers };
}

export function scrollRegionFocusCss(color: string): string {
  return [
    `[${SCROLL_REGION_ATTRIBUTE}]:focus { outline: none; }`,
    `[${SCROLL_REGION_ATTRIBUTE}]:focus-visible { outline: 2px solid ${color}; outline-offset: -2px; }`,
  ].join('\n');
}
