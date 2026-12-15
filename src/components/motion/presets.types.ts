import type { EntryOrExitLayoutType } from 'react-native-reanimated';

export type LayoutAnim = EntryOrExitLayoutType;

export type EnterKind =
  | 'message'
  | 'eventRow'
  | 'chip'
  | 'fade'
  | 'popover'
  | 'banner'
  | 'panelContent'
  | 'hero'
  | 'heroItem';

export type ExitKind =
  | 'fade'
  | 'chip'
  | 'popover'
  | 'banner'
  | 'typing';

export type EnterOptions = {
  reduced?: boolean;
  index?: number;
  delay?: number;
  own?: boolean;
};

export type ExitOptions = { reduced?: boolean; index?: number };
