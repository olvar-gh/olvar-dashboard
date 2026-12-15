import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

export type GlassSurfaceProps = {
  children?: ReactNode;
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export const flatSurfaceShadow = '0px 1px 2px 0px rgba(0, 0, 0, 0.06), 0px 8px 24px 0px rgba(0, 0, 0, 0.10)';

export function GlassSurface({ children, style, testID }: GlassSurfaceProps) {
  return (
    <View testID={testID} style={[styles.flat, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flat: {
    backgroundColor: colors.surface.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
    boxShadow: flatSurfaceShadow,
  },
});
