import type { StyleProp, ViewStyle } from 'react-native';

import type { IconName } from './registry';

export type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
