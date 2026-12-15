import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useChatHistory, useDevice, useSession } from '@/data';
import { useMessageVisit } from '@/features/conversation/messageScroll';
import { MESSAGE_QUERY_KEY, messageIdFromParam } from '@/features/notifications/config';

import { deviceFlags, type FlagStore } from './deviceFlags';

export type GateState = 'pending' | 'onboarding' | 'app';

export function onboardingKey(userId: string): string {
  return `olvar.onboarding.seen.${userId}`;
}

export type GateInput = {
  userId: string | undefined;
  seen: boolean;
  messageVisit?: boolean;
  paired: boolean | undefined;
  messageCount: number | undefined;
  historyFailed: boolean;
};

export function gateFor(input: GateInput): GateState {
  if (!input.userId) return 'pending';
  if (input.messageVisit || input.seen || input.historyFailed || input.paired === false) return 'app';
  if (input.messageCount === undefined || input.paired === undefined) return 'pending';
  return input.messageCount === 0 ? 'onboarding' : 'app';
}

export function useOnboardingGate(store: FlagStore = deviceFlags): { state: GateState; finish: () => void } {
  const { session } = useSession();
  const history = useChatHistory();
  const device = useDevice();
  const userId = session?.userId;
  const messageVisit = useMessageVisit(messageIdFromParam(useLocalSearchParams()[MESSAGE_QUERY_KEY]) != null);
  const [finished, setFinished] = useState<string | null>(null);
  const seen = !!userId && (finished === userId || store.get(onboardingKey(userId)) === '1');
  const finish = useCallback(() => {
    if (!userId) return;
    store.set(onboardingKey(userId), '1');
    setFinished(userId);
  }, [store, userId]);
  const paired = device.isError ? true : device.data === undefined ? undefined : device.data !== null;
  const messageCount = history.messages?.length;
  const state = gateFor({ userId, seen, messageVisit, paired, messageCount, historyFailed: history.isError });
  useEffect(() => {
    if (userId && !seen && !messageVisit && paired && !history.isError && messageCount) {
      store.set(onboardingKey(userId), '1');
    }
  }, [history.isError, messageCount, messageVisit, paired, seen, store, userId]);
  return { state, finish };
}
