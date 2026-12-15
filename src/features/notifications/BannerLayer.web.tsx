import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { InAppBanner } from '@/components/agent';
import { agentWebLayout } from '@/features/shell/webLayout';

import { dismissBanner, useBanner, type Banner } from './banner';

export const BANNER_TEST_ID = 'in-app-banner';

const BANNER_GAP_UNDER_HEADER = 16;
const PHONE_TOP = 8;
const fixed = 'fixed' as ViewStyle['position'];

export function bannerPlacement(width: number): ViewStyle {
  const layout = agentWebLayout(width);
  if (layout.mode === 'phone') {
    return { top: PHONE_TOP, left: layout.pagePaddingX, right: layout.pagePaddingX, alignItems: 'center' };
  }
  return { top: layout.headerHeight + BANNER_GAP_UNDER_HEADER, right: layout.pagePaddingX, alignItems: 'flex-end' };
}

export function BannerLayer({ onOpen }: { onOpen: (banner: Banner) => void }) {
  const banner = useBanner();
  const { width } = useWindowDimensions();
  const [shown, setShown] = useState<Banner | null>(null);
  if (banner && banner !== shown) setShown(banner);
  const current = banner ?? shown;
  const phone = agentWebLayout(width).mode === 'phone';
  return (
    <View pointerEvents="box-none" style={[styles.layer, bannerPlacement(width)]}>
      <InAppBanner
        visible={!!banner}
        bannerKey={current?.key}
        title={current?.title ?? ''}
        body={current?.body ?? ''}
        onPress={() => {
          if (banner) onOpen(banner);
        }}
        onDismiss={dismissBanner}
        style={phone ? undefined : styles.banner}
        testID={BANNER_TEST_ID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: fixed, zIndex: 30 },
  banner: { width: 370 },
});
