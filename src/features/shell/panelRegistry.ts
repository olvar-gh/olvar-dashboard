import type { ComponentType } from 'react';

import { CarePanel, LogCarePanel } from '@/features/care';
import { MoodPanel } from '@/features/mood';
import { PairingHelpPanel } from '@/features/onboarding';
import { ProfilePanel } from '@/features/profile';
import { InsightPanel } from '@/features/widgets';

import type { PanelName, PanelProps } from './panels';

export const panelComponents: Readonly<Record<PanelName, ComponentType<PanelProps>>> = {
  mood: MoodPanel,
  care: CarePanel,
  'log-care': LogCarePanel,
  insight: InsightPanel,
  profile: ProfilePanel,
  pairing: PairingHelpPanel,
};
