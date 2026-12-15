import { router, type Stack } from 'expo-router';
import type { ComponentProps } from 'react';

import { iosGroupedBackground } from '@/components/ui/color';
import { colors, iosColors, typography } from '@/theme';

type StackOptions = NonNullable<ComponentProps<typeof Stack>['screenOptions']>;

export const nativeStackOptions = {
  headerLargeTitle: true,
  headerTransparent: true,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal',
  headerLargeTitleStyle: { fontFamily: typography.iosLargeTitle.fontFamily, color: iosColors.labelPrimary },
  headerTitleStyle: { fontFamily: typography.iosSubheadlineEmphasized.fontFamily, color: iosColors.labelPrimary },
  contentStyle: { backgroundColor: iosGroupedBackground },
} satisfies StackOptions;

export function sheetOptions(detents: readonly number[]) {
  return {
    headerShown: false,
    presentation: 'formSheet',
    sheetGrabberVisible: true,
    sheetAllowedDetents: [...detents],
    sheetInitialDetentIndex: 0,
    contentStyle: { backgroundColor: colors.bg.canvas },
  } satisfies StackOptions;
}

const backItems = () => [
  {
    type: 'button' as const,
    label: 'Back',
    icon: { type: 'sfSymbol' as const, name: 'chevron.left' as const },
    onPress: () => router.back(),
  },
];

type ScreenOptionsArgs = { route: { key?: string }; navigation: { getState: () => { routes: { key: string }[] } } };

export function pushedStackOptions({ route, navigation }: ScreenOptionsArgs) {
  const first = navigation.getState().routes[0]?.key === route.key;
  return first ? { ...nativeStackOptions, unstable_headerLeftItems: backItems } : nativeStackOptions;
}
