import { SymbolView } from 'expo-symbols';

import { colors } from '@/theme/tokens';

import type { IconProps } from './Icon.types';
import { glyphs, iconSize } from './registry';
import { CUSTOM_SPROUT, sfSymbols } from './sf-symbols';

export type { IconProps } from './Icon.types';

export function Icon({ name, size, color = colors.text.secondary, style, testID }: IconProps) {
  const px = size ?? iconSize(name);
  const symbol = sfSymbols[name];
  if (symbol === CUSTOM_SPROUT) {
    const Sprout = glyphs.sprout.svg;
    return <Sprout width={px} height={px} color={color} style={style} testID={testID} accessible={false} />;
  }
  return (
    <SymbolView
      name={symbol}
      size={px}
      weight="medium"
      tintColor={color}
      resizeMode="scaleAspectFit"
      style={style ? [{ width: px, height: px }, style] : { width: px, height: px }}
      testID={testID}
      accessible={false}
    />
  );
}
