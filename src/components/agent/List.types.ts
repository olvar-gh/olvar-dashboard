import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { SemanticIconName } from '@/components/icons';

export type ListAccessory = 'chevron' | 'toggle' | 'check' | 'none';

export type ListRowProps = {
  label: string;
  labelLines?: number;
  subtitle?: string;
  value?: string;
  icon?: SemanticIconName;
  iconTint?: string;
  accessory?: ListAccessory;
  on?: boolean;
  onToggle?: (on: boolean) => void;
  checked?: boolean;
  onPress?: () => void;
  separator?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  trailing?: ReactNode;
  testID?: string;
};

export type ListSectionProps = {
  header?: string;
  footer?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
