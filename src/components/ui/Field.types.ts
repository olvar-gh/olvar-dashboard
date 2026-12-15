import type { Ref } from 'react';
import type { StyleProp, TextInputInstance, TextInputProps, ViewStyle } from 'react-native';

type Common = {
  label: string;
  hint?: string;
  error?: boolean;
  separator?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export type FieldProps = Common & Omit<TextInputProps, 'style'> & { ref?: Ref<TextInputInstance> };

export type SelectFieldProps = Common & {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  onPress?: () => void;
};
