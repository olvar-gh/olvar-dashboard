import { motion } from '@/theme';

import type { PresencePhase } from './usePresence';
import type { PanelPresentation } from './panels';

export type OverlayKind = Extract<PanelPresentation, 'drawer' | 'bottom-sheet' | 'popover'>;

export type OverlayFrame = {
  opacity: number;
  translateX: number;
  translateY: number;
  scale: number;
  durationMs: number;
  easing: readonly [number, number, number, number];
};

const hidden: Record<OverlayKind, Pick<OverlayFrame, 'translateX' | 'translateY' | 'scale'>> = {
  drawer: { translateX: motion.distance.drawerOffset, translateY: 0, scale: 1 },
  'bottom-sheet': { translateX: 0, translateY: motion.distance.drawerOffset, scale: 1 },
  popover: { translateX: 0, translateY: motion.distance.riseSmall, scale: motion.scale.popoverEnter },
};

const enterMs: Record<OverlayKind, number> = {
  drawer: motion.duration.slow,
  'bottom-sheet': motion.duration.slow,
  popover: motion.duration.base,
};

const exitMs: Record<OverlayKind, number> = {
  drawer: motion.duration.base,
  'bottom-sheet': motion.duration.base,
  popover: motion.duration.fast,
};

export function overlayExitMs(kind: OverlayKind, reduced: boolean): number {
  return reduced ? motion.reducedMotion.fade : exitMs[kind];
}

export function overlayFrame(kind: OverlayKind, phase: PresencePhase, reduced: boolean): OverlayFrame {
  const shown = phase === 'shown';
  const offset = shown || reduced ? { translateX: 0, translateY: 0, scale: 1 } : hidden[kind];
  const durationMs = reduced ? motion.reducedMotion.fade : phase === 'exiting' ? exitMs[kind] : enterMs[kind];
  const easing = phase === 'exiting' || reduced ? motion.easing.outSoft : motion.easing.out;
  return { opacity: shown ? 1 : 0, ...offset, durationMs, easing };
}

export function scrimFrame(phase: PresencePhase, reduced: boolean): Pick<OverlayFrame, 'opacity' | 'durationMs' | 'easing'> {
  const shown = phase === 'shown';
  const durationMs = reduced ? motion.reducedMotion.fade : shown ? motion.duration.moderate : motion.duration.base;
  return { opacity: shown ? 1 : 0, durationMs, easing: motion.easing.outSoft };
}

export function contentFrame(phase: PresencePhase, reduced: boolean): Pick<OverlayFrame, 'opacity' | 'translateY' | 'durationMs' | 'easing'> & { delayMs: number } {
  const shown = phase === 'shown';
  return {
    opacity: shown ? 1 : 0,
    translateY: shown || reduced ? 0 : motion.distance.rise,
    durationMs: reduced ? motion.reducedMotion.fade : motion.duration.base,
    delayMs: shown && !reduced ? motion.delay.innerContent : 0,
    easing: motion.easing.out,
  };
}
