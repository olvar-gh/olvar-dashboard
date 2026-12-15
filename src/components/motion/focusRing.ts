import { Platform, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

export const focusRingStyle: ViewStyle =
  Platform.OS === 'web'
    ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: colors.brand.sage, outlineOffset: 2 } as ViewStyle)
    : {};

export const noOutlineStyle: ViewStyle = Platform.OS === 'web' ? ({ outlineWidth: 0 } as ViewStyle) : {};

export const webHoverTransition: ViewStyle =
  Platform.OS === 'web'
    ? ({
        transitionProperty: 'background-color, box-shadow, border-color',
        transitionDuration: '150ms',
        transitionTimingFunction: 'cubic-bezier(0.33, 1, 0.68, 1)',
      } as ViewStyle)
    : {};
