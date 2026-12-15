import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { IconName } from '@/components/icons';

export type ListRowStatus = { label: string; live: boolean };

export type ListRowProps = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  status?: ListRowStatus;
  action?: ReactNode;
  divider?: boolean;
  wrap?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
