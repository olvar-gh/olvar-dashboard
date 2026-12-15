import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type CardProps = {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children?: ReactNode;
  minHeight?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
