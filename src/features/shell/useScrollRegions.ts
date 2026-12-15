import { useEffect, type RefObject } from 'react';

import { colors } from '@/theme';

import { scrollRegionFocusCss, syncScrollRegions } from './scrollRegions';

const FOCUS_STYLE_ID = 'panel-scroll-region-focus';

function installFocusStyle(): void {
  if (document.getElementById(FOCUS_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = FOCUS_STYLE_ID;
  style.textContent = scrollRegionFocusCss(colors.brand.sage);
  document.head.appendChild(style);
}

function overflowOf(element: HTMLElement) {
  const style = getComputedStyle(element);
  return { overflowX: style.overflowX, overflowY: style.overflowY };
}

export function useScrollRegions(container: RefObject<unknown>, active: string | null, labelledBy: string): void {
  useEffect(() => {
    if (!active || typeof document === 'undefined' || typeof window === 'undefined') return;
    const node = container.current as HTMLElement | null;
    if (!node || typeof node.querySelectorAll !== 'function') return;
    installFocusStyle();
    const watched = new Set<Element>();
    let frame: number | null = null;
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => schedule());
    const sync = () => {
      frame = null;
      const { scrollers } = syncScrollRegions(node, labelledBy, overflowOf);
      for (const scroller of scrollers) {
        const content = scroller.firstElementChild;
        if (content && !watched.has(content)) {
          watched.add(content);
          resize?.observe(content);
        }
      }
    };
    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(sync);
    };
    resize?.observe(node);
    const mutations = new MutationObserver(schedule);
    mutations.observe(node, { childList: true, subtree: true });
    window.addEventListener('resize', schedule);
    sync();
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      resize?.disconnect();
      mutations.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [container, active, labelledBy]);
}
