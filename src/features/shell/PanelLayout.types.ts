import type { ReactNode } from 'react';

import type { PanelPresentation } from './panels';

export type PanelLayoutProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  presentation: PanelPresentation;
  children?: ReactNode;
  testID?: string;
};

export const PANEL_TITLE_ID = 'panel-title';
