import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

export type FadeProps = {
  edge: 'top' | 'bottom';
  height: number;
  solid?: number;
  style?: StyleProp<ViewStyle>;
};

export function Fade({ edge, height, solid = 0.4, style }: FadeProps) {
  const id = `fade-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (height <= 0) return null;
  const top = edge === 'top';
  const stops = top
    ? [[0, 1], [solid, 1], [1, 0]]
    : [[0, 0], [1 - solid, 1], [1, 1]];
  return (
    <View pointerEvents="none" aria-hidden style={[styles.root, top ? styles.top : styles.bottom, { height }, style]}>
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {stops.map(([offset, opacity], index) => (
              <Stop key={index} offset={offset} stopColor={colors.bg.canvas} stopOpacity={opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0 },
  top: { top: 0 },
  bottom: { bottom: 0 },
});
