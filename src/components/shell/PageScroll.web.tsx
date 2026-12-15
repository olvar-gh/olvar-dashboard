import { StyleSheet, View } from 'react-native';

import { colors, useBreakpoint } from '@/theme';

import type { PageScrollProps } from './PageScroll';

export type { PageScrollProps } from './PageScroll';

export function PageScroll({ style, contentContainerStyle, children, testID }: PageScrollProps) {
  const bp = useBreakpoint();
  return (
    <View
      testID={testID}
      style={[
        styles.page,
        {
          paddingHorizontal: bp.shell.paddingX,
          paddingTop: bp.shell.paddingTop,
          paddingBottom: 40,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.content,
          { gap: bp.screens.page.headerToContent },
          bp.shell.contentMaxWidth !== null && { maxWidth: bp.shell.contentMaxWidth },
          contentContainerStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.bg.canvas },
  content: { width: '100%' },
});
