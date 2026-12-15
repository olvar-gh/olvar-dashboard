import type { SFSymbol } from 'sf-symbols-typescript';

import type { IconName } from '@/components/icons';

export type NavBarAction = {
  label: string;
  sf: SFSymbol;
  icon: IconName;
  onPress?: () => void;
  disabled?: boolean;
};

export type NavBarProps = {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: readonly NavBarAction[];
};
