import { FadeIn } from 'react-native-reanimated';

import { ease } from './config';
import { enterSpec } from './Enter';
import { enterDelay, exiting, reducedEnter } from './presets.shared';
import type { EnterKind, EnterOptions, LayoutAnim } from './presets.types';

export { exiting } from './presets.shared';
export type * from './presets.types';

export function entering(kind: EnterKind, options: EnterOptions = {}): LayoutAnim {
  const delay = enterDelay(kind, options);
  if (options.reduced) return reducedEnter(delay);
  return FadeIn.duration(enterSpec(kind, options.own).webMs).delay(delay).easing(ease.out);
}

export const presets = { entering, exiting };
