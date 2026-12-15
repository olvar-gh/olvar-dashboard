import type { ReactNode } from 'react';

export type ConversationLayout = 'phone' | 'desktop';

export type ConversationScreenProps = {
  layout: ConversationLayout;
  topInset: number;
  setup?: ReactNode;
};
