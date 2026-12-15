import { Easing, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

import { motion } from '@/theme';

export const ease = {
  out: Easing.bezier(...motion.easing.out),
  outSoft: Easing.bezier(...motion.easing.outSoft),
  wave: Easing.bezier(...motion.easing.wave),
  linear: Easing.linear,
};

export type SpringName = keyof typeof motion.spring;

export function springConfig(name: SpringName): WithSpringConfig {
  const s = motion.spring[name];
  return { stiffness: s.stiffness, damping: s.damping, mass: s.mass };
}

export function timing(ms: number, curve: 'out' | 'outSoft' | 'wave' | 'linear' = 'out'): WithTimingConfig {
  return { duration: ms, easing: ease[curve] };
}

export const iosFade: WithTimingConfig = { duration: motion.iosTiming.fade, easing: Easing.out(Easing.cubic) };

export const iosColour: WithTimingConfig = { duration: motion.iosTiming.colour, easing: Easing.inOut(Easing.quad) };
