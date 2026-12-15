import { Platform } from 'react-native';

import { colors } from '@/theme/tokens';

import type { IconProps } from './Icon.types';
import { icons, iconSize } from './registry';

export type { IconProps } from './Icon.types';

export function Icon({ name, size, color = colors.text.secondary, style, testID }: IconProps) {
  const Glyph = icons[name];
  const px = size ?? iconSize(name);
  const hidden = Platform.OS === 'web' ? { 'aria-hidden': true } : { accessible: false };
  return <Glyph color={color} style={style} testID={testID} {...hidden} width={px} height={px} />;
}
