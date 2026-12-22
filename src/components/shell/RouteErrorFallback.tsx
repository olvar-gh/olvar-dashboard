import type { ErrorBoundaryProps } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui';
import { iosGroupedBackground } from '@/components/ui/color';
import { colors } from '@/theme';

export function RouteErrorFallback({ retry }: ErrorBoundaryProps) {
  return (
    <View testID="route-error" style={styles.page}>
      <EmptyState
        icon="alert"
        title="Something went wrong"
        body="This screen couldn’t be shown. Try again to reload it."
        action={{ label: 'Try again', onPress: () => void retry() }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    padding: 24,
    backgroundColor: Platform.OS === 'web' ? colors.bg.canvas : iosGroupedBackground,
  },
});
