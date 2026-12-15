import type { ComponentType } from 'react';

import { usePlant } from '@/data';
import { ConversationTransition } from '@/features/conversation/ConversationTransition';
import { PlantLoadErrorScreen } from '@/features/onboarding';

import { useOnboardingGate } from './onboardingGate';

export type HomeProps = { onboarding: boolean; finish: () => void };

export function AgentHomeGate({ content: Content }: { content: ComponentType<HomeProps> }) {
  const gate = useOnboardingGate();
  const plant = usePlant();
  if (plant.data === undefined && plant.isError) {
    return <PlantLoadErrorScreen retrying={plant.isFetching} onRetry={() => void plant.refetch()} />;
  }
  return (
    <ConversationTransition home loading={gate.state === 'pending'}>
      <Content onboarding={gate.state === 'onboarding'} finish={gate.finish} />
    </ConversationTransition>
  );
}
