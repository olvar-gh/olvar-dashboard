import type { StyleProp, ViewStyle } from 'react-native';

import type { SemanticIconName } from '@/components/icons';

export type IconButtonProps = {
  icon: SemanticIconName;
  accessibilityLabel: string;
  onPress?: () => void;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};
