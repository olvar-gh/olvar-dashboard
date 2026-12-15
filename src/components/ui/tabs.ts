import type { SFSymbol } from 'sf-symbols-typescript';

import type { IconName } from '@/components/icons';

export type AppTab = { name: string; label: string; sf: SFSymbol; icon: IconName };

export const appTabs: readonly AppTab[] = [
  { name: 'index', label: 'Home', sf: 'house', icon: 'home' },
  { name: 'sensors', label: 'Sensors', sf: 'waveform.path.ecg', icon: 'activity' },
  { name: 'timeline', label: 'Timeline', sf: 'clock', icon: 'clock' },
  { name: 'chat', label: 'Chat', sf: 'bubble.left', icon: 'chat' },
];
