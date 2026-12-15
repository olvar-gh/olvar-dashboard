import type { ReactNode } from 'react';

export type PageHeaderDateNav = {
  label: string;
  onPrev?: () => void;
  onNext?: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  prevLabel?: string;
  nextLabel?: string;
};

export type PageHeaderProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  dateNav?: PageHeaderDateNav;
  avatar?: string;
  onAvatarPress?: () => void;
};
