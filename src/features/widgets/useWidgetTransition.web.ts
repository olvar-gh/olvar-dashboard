import { useLayoutEffect, useRef } from 'react';

import { useReduceMotion } from '@/components/motion';
import { anchorOf, PANEL_TITLE_ID, type AnchorRect, type PanelName } from '@/features/shell';
import { agentRadius, motion, useBreakpoint } from '@/theme';

function clipFrom(source: AnchorRect, drawer: HTMLElement) {
  const left = source.x - (window.innerWidth - drawer.offsetWidth);
  const right = drawer.offsetWidth - left - source.width;
  const bottom = drawer.offsetHeight - source.y - source.height;
  return `inset(${source.y}px ${right}px ${bottom}px ${left}px round ${agentRadius.widget}px)`;
}

export function useWidgetTransition(current: PanelName | null, kind: PanelName) {
  const reduced = useReduceMotion();
  const phone = useBreakpoint().tier === 'compact';
  const source = useRef<AnchorRect | null>(null);
  const animation = useRef<Animation | null>(null);
  const expanded = `inset(0px 0px 0px 0px round ${agentRadius.drawer}px 0px 0px ${agentRadius.drawer}px)`;

  useLayoutEffect(() => {
    if (!source.current) return;
    const drawer = document.getElementById(PANEL_TITLE_ID)?.closest<HTMLElement>('[role="dialog"]');
    if (phone || reduced || !drawer?.animate || (current && current !== kind)) {
      animation.current?.cancel();
      source.current = null;
      return;
    }
    const opening = current === kind;
    const collapsed = clipFrom(source.current, drawer);
    const previous = getComputedStyle(drawer).clipPath;
    animation.current?.cancel();
    animation.current = drawer.animate(
      [
        { clipPath: previous && previous !== 'none' ? previous : opening ? collapsed : expanded },
        { clipPath: opening ? expanded : collapsed },
      ],
      {
        duration: opening ? motion.duration.slow : motion.duration.base,
        easing: motion.cssEasing(opening ? motion.easing.out : motion.easing.outSoft),
      },
    );
    animation.current.onfinish = () => { animation.current = null; };
    if (!opening) source.current = null;
  }, [current, kind, phone, reduced, expanded]);

  function start(node: unknown) {
    source.current = anchorOf(node);
    return source.current;
  }
  return { start, style: undefined };
}
