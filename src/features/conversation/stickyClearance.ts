export const STICKY_TOP_SELECTOR = '[data-testid="agent-home-header"], [data-testid="widget-pills"]';

type Measured = { position: string; bottom: number };

export function clearanceBelow(stuck: readonly Measured[], gap: number, fallback: number): number {
  const bottom = stuck
    .filter((item) => item.position === 'sticky' || item.position === 'fixed')
    .reduce((lowest, item) => Math.max(lowest, item.bottom), 0);
  return bottom > 0 ? bottom + gap : fallback;
}

export function stickyTopClearance(doc: Document, gap: number, fallback: number): number {
  const view = doc.defaultView;
  const measured = Array.from(doc.querySelectorAll(STICKY_TOP_SELECTOR), (element) => ({
    position: view?.getComputedStyle(element).position ?? '',
    bottom: element.getBoundingClientRect().bottom,
  }));
  return clearanceBelow(measured, gap, fallback);
}
