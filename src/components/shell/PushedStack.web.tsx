import { Slot } from 'expo-router';

import type { PushedStackProps } from './PushedStack';

export type { PushedStackProps } from './PushedStack';

export function PushedStack(_props: PushedStackProps) {
  return <Slot />;
}
