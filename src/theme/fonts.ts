import { useFonts } from 'expo-font';

import type { FontWeight } from './tokens';

export const interFamily: Record<FontWeight, string> = {
  400: 'Inter-Regular',
  500: 'Inter-Medium',
  600: 'Inter-SemiBold',
  700: 'Inter-Bold',
};

export const frauncesFamily = 'Fraunces';

export const fontFiles = {
  [interFamily[400]]: require('../../assets/fonts/Inter-Regular.ttf'),
  [interFamily[500]]: require('../../assets/fonts/Inter-Medium.ttf'),
  [interFamily[600]]: require('../../assets/fonts/Inter-SemiBold.ttf'),
  [interFamily[700]]: require('../../assets/fonts/Inter-Bold.ttf'),
  [frauncesFamily]: require('../../assets/fonts/Fraunces-Variable.ttf'),
};

export function useAppFonts() {
  return useFonts(fontFiles);
}
