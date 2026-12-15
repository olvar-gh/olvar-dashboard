import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InAppBanner } from '@/components/agent';

import { dismissBanner, useBanner, type Banner } from './banner';

export const BANNER_TEST_ID = 'in-app-banner';

export function BannerLayer({ onOpen }: { onOpen: (banner: Banner) => void }) {
  const banner = useBanner();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState<Banner | null>(null);
  if (banner && banner !== shown) setShown(banner);
  const current = banner ?? shown;
  return (
    <View pointerEvents="box-none" style={[styles.layer, { paddingTop: Math.max(insets.top - 8, 8) }]}>
      <InAppBanner
        visible={!!banner}
        title={current?.title ?? ''}
        body={current?.body ?? ''}
        onPress={() => {
          if (banner) onOpen(banner);
        }}
        onDismiss={dismissBanner}
        testID={BANNER_TEST_ID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16, zIndex: 30 },
});
