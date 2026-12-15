export const duration = {
  fast: 150,
  base: 200,
  moderate: 250,
  slow: 300,
} as const;

export const loop = {
  typing: 1200,
  shimmer: 1400,
} as const;

export type CubicBezier = readonly [number, number, number, number];

export const easing = {
  out: [0.22, 1, 0.36, 1],
  outSoft: [0.33, 1, 0.68, 1],
  wave: [0.37, 0, 0.63, 1],
} as const satisfies Record<string, CubicBezier>;

export function cssEasing(curve: CubicBezier): string {
  return `cubic-bezier(${curve.join(', ')})`;
}

export type SpringToken = { stiffness: number; damping: number; mass: number };

export const spring = {
  press: { stiffness: 816, damping: 51.4, mass: 1 },
  snappy: { stiffness: 439, damping: 35.6, mass: 1 },
  smooth: { stiffness: 247, damping: 31.4, mass: 1 },
  gentle: { stiffness: 158, damping: 21.6, mass: 1 },
  bouncy: { stiffness: 322, damping: 25.1, mass: 1 },
} as const satisfies Record<string, SpringToken>;

export const iosTiming = {
  fade: 200,
  colour: 300,
} as const;

export const delay = {
  burstStagger: 60,
  burstStaggerCap: 3,
  chipStagger: 40,
  typingShow: 300,
  innerContent: 100,
  unreadHold: 1500,
  bannerDismiss: 5000,
  skeletonShow: 150,
  skeletonMin: 300,
} as const;

export const distance = {
  rise: 8,
  riseSmall: 4,
  drawerOffset: 24,
} as const;

export const scale = {
  pressCard: 0.97,
  pressControl: 0.96,
  popoverEnter: 0.96,
  heroAvatar: 0.92,
} as const;

export const reducedMotion = {
  fade: duration.fast,
  staticOpacity: 0.6,
} as const;

export function burstDelay(index: number): number {
  return Math.min(Math.max(0, index), delay.burstStaggerCap) * delay.burstStagger;
}
