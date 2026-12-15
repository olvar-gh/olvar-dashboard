import {
  onlineManager, useInfiniteQuery, useMutation, useMutationState, useQuery, useQueryClient,
  type MutateOptions, type QueryClient,
} from '@tanstack/react-query';
import { uuid } from 'expo';
import { getNetworkStateAsync } from 'expo-network';

import { useDataSource } from '../context';
import { keys } from '../keys';
import { DataError } from '../source';
import type { CareCursor, CareLogInput, CareLogResult, Reminder, ReminderInput } from '../types';
import { addChatMessage } from './chat';
import { usePlant } from './plant';

export const CARE_PAGE_SIZE = 30;

export function useCareOverview() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  return useQuery({ queryKey: keys.careOverview(id ?? ''), enabled: !!id, queryFn: () => source.getCareOverview(id!) });
}

export function useCareEvents() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  const query = useInfiniteQuery({
    queryKey: keys.careEvents(id ?? ''),
    enabled: !!id,
    initialPageParam: null as CareCursor | null,
    queryFn: ({ pageParam }) => source.listCareEvents(id!, CARE_PAGE_SIZE, pageParam ?? undefined),
    getNextPageParam: (page) => {
      const oldest = page.at(-1);
      if (!oldest || page.length < CARE_PAGE_SIZE) return;
      return { occurred_at: oldest.occurred_at, id: oldest.id };
    },
  });
  const pending = useMutationState({
    filters: { mutationKey: keys.logCare(id ?? ''), status: 'pending' },
    select: (mutation) => mutation.state.variables as CareLogInput,
  });
  return { ...query, events: query.data?.pages.flat(), pending };
}

export function useReminders() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  return useQuery({ queryKey: keys.reminders(id ?? ''), enabled: !!id, queryFn: () => source.listReminders(id!) });
}

export function invalidateCare(qc: QueryClient, id: string) {
  for (const key of [keys.careEvents, keys.careOverview, keys.reminders, keys.mood]) {
    void qc.invalidateQueries({ queryKey: key(id) });
  }
}

type InputWithOptionalKey<T> = Omit<T, 'idempotency_key'> & { idempotency_key?: string };

function useCareAction<T extends CareLogInput | ReminderInput, R>(
  mutationKey: readonly string[], action: (input: T) => Promise<R>, confirmed: (result: R) => void,
) {
  const source = useDataSource();
  const mutation = useMutation({
    mutationKey,
    networkMode: 'always',
    retry: false,
    mutationFn: async (input: T) => {
      if (!onlineManager.isOnline()) throw new DataError('Offline', 'offline');
      if (source.kind === 'supabase') {
        const state = await getNetworkStateAsync().catch(() => null);
        if (state?.isConnected === false || state?.isInternetReachable === false) throw new DataError('Offline', 'offline');
      }
      return action(input);
    },
    onSuccess: confirmed,
  });
  const request = (input: InputWithOptionalKey<T>) => ({
    ...input, idempotency_key: input.idempotency_key ?? uuid.v4(),
  } as T);
  return {
    ...mutation,
    mutate: (input: InputWithOptionalKey<T>, options?: MutateOptions<R, Error, T>) => mutation.mutate(request(input), options),
    mutateAsync: (input: InputWithOptionalKey<T>, options?: MutateOptions<R, Error, T>) =>
      mutation.mutateAsync(request(input), options),
    retry: () => {
      if (mutation.isError) mutation.mutate(mutation.variables);
    },
  };
}

export function useLogCare() {
  const source = useDataSource();
  const qc = useQueryClient();
  const id = usePlant().data?.id ?? '';
  return useCareAction<CareLogInput, CareLogResult>(keys.logCare(id), (input) => source.logCare(id, input), (result) => {
    for (const message of result.messages) addChatMessage(qc, message);
    invalidateCare(qc, id);
    void qc.invalidateQueries({ queryKey: keys.chatUnread(id) });
  });
}

export function useCreateReminder() {
  const source = useDataSource();
  const qc = useQueryClient();
  const id = usePlant().data?.id ?? '';
  const queryKey = keys.reminders(id);
  return useCareAction<ReminderInput, Reminder>(queryKey, (input) => source.createReminder(id, input), (reminder) => {
    qc.setQueryData<Reminder[]>(queryKey, (rows = []) => [...rows.filter((r) => r.kind !== reminder.kind), reminder]);
    void qc.invalidateQueries({ queryKey });
  });
}
