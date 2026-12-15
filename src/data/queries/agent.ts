import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useDataSource } from '../context';
import { keys } from '../keys';
import type { AgentSettings, AgentSettingsPatch, Insight, PushRegistration } from '../types';
import { usePlant } from './plant';

export function useMood() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  return useQuery({ queryKey: keys.mood(id ?? ''), enabled: !!id, queryFn: () => source.getMood(id!) });
}

export function useAgentSettings() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  return useQuery({ queryKey: keys.agentSettings(id ?? ''), enabled: !!id, queryFn: () => source.getAgentSettings(id!) });
}

export function useUpdateAgentSettings() {
  const source = useDataSource();
  const qc = useQueryClient();
  const id = usePlant().data?.id ?? '';
  const queryKey = keys.agentSettings(id);
  return useMutation({
    mutationKey: queryKey,
    scope: { id: 'agent-settings:' + id },
    mutationFn: (patch: AgentSettingsPatch) => source.updateAgentSettings(id, patch),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<AgentSettings>(queryKey);
      if (previous) qc.setQueryData(queryKey, { ...previous, ...patch });
      return previous;
    },
    onError: (_error, patch, previous) => {
      if (!previous) return;
      qc.setQueryData<AgentSettings>(queryKey, (current) => {
        if (!current) return current;
        const rollback = Object.keys(patch).filter((k) => {
          const key = k as keyof AgentSettingsPatch;
          return current[key] === patch[key];
        });
        return { ...current, ...Object.fromEntries(rollback.map((key) => [key, previous[key as keyof AgentSettingsPatch]])) };
      });
    },
    onSuccess: (settings) => {
      if (qc.isMutating({ mutationKey: queryKey }) === 1) qc.setQueryData(queryKey, settings);
      void qc.invalidateQueries({ queryKey: keys.mood(id) });
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey: queryKey }) === 1) void qc.invalidateQueries({ queryKey });
    },
  });
}

export function useInsights() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  const query = useQuery({ queryKey: keys.insights(id ?? ''), enabled: !!id, queryFn: () => source.listInsights(id!) });
  return { ...query, unreadCount: query.data?.filter((item) => !item.read_at).length ?? 0 };
}

export function useMarkInsightRead() {
  const source = useDataSource();
  const qc = useQueryClient();
  const id = usePlant().data?.id ?? '';
  const queryKey = keys.insights(id);
  const replace = (row: Insight) => qc.setQueryData<Insight[]>(queryKey, (rows) =>
    rows?.map((item) => item.id === row.id ? row : item));
  return useMutation({
    mutationFn: (insightId: number) => source.markInsightRead(insightId),
    onMutate: async (insightId) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<Insight[]>(queryKey)?.find((row) => row.id === insightId);
      if (previous && !previous.read_at) {
        replace({ ...previous, read_at: (source.fixedNow ?? new Date()).toISOString() });
        return previous;
      }
    },
    onError: (_error, _id, previous) => {
      if (previous) replace(previous);
    },
    onSuccess: (row) => { replace(row); },
  });
}

export function useChatUnread() {
  const source = useDataSource();
  const id = usePlant().data?.id;
  return useQuery({ queryKey: keys.chatUnread(id ?? ''), enabled: !!id, queryFn: () => source.getChatUnread(id!) });
}

export function useUnreadCount() {
  return useChatUnread().data?.unread_count ?? 0;
}

export function useMarkChatRead() {
  const source = useDataSource();
  const qc = useQueryClient();
  const id = usePlant().data?.id ?? '';
  return useMutation({
    mutationFn: (messageId: number) => source.markChatRead(id, messageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.chatUnread(id) }),
  });
}

export function useRegisterPush() {
  const source = useDataSource();
  return useMutation({ mutationFn: (registration: PushRegistration) => source.registerPush(registration) });
}

export function useUnregisterPush() {
  const source = useDataSource();
  return useMutation({ mutationFn: (token: string) => source.unregisterPush(token) });
}
