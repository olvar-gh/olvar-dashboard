import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useDataSource } from '../context';
import { keys } from '../keys';
import type { ChatError } from '../source';
import type { AgentMessage, ChatCursor, ChatMessageRow } from '../types';
import { usePlant } from './plant';

export const CHAT_PAGE_SIZE = 50;

const NO_ROWS: AgentMessage[] = [];

export function compareMessages(a: Pick<AgentMessage, 'id'>, b: Pick<AgentMessage, 'id'>) {
  return a.id - b.id;
}

export function useChatHistory() {
  const source = useDataSource();
  const plantId = usePlant().data?.id;
  const query = useInfiniteQuery({
    queryKey: keys.chat(plantId ?? ''),
    enabled: !!plantId,
    initialPageParam: null as ChatCursor | null,
    queryFn: ({ pageParam }) => source.getChatPage(plantId!, CHAT_PAGE_SIZE, pageParam ?? undefined),
    getNextPageParam: (last) => {
      const oldest = last[last.length - 1];
      return last.length < CHAT_PAGE_SIZE || !oldest ? undefined : { id: oldest.id };
    },
  });
  const live = useQuery({
    queryKey: keys.chatLive(plantId ?? ''),
    queryFn: () => NO_ROWS,
    enabled: false,
    initialData: NO_ROWS,
    staleTime: Infinity,
  }).data;
  const pages = query.data?.pages;
  const messages = useMemo<ChatMessageRow[] | undefined>(() => {
    if (!pages) return;
    const loaded = pages.flat();
    const ids = new Set(loaded.map((m) => m.id));
    return [...loaded, ...live.filter((m) => !ids.has(m.id))].sort(compareMessages);
  }, [pages, live]);
  const latest = messages?.findLast((message) => message.role === 'plant');
  const suggestions = latest?.kind === 'text' || latest?.kind === 'care_prompt' ? latest.payload.suggestions : undefined;
  return { ...query, messages, suggestions: suggestions ?? [] };
}

export function addChatMessage(qc: QueryClient, row: AgentMessage) {
  qc.setQueryData<AgentMessage[]>(keys.chatLive(row.plant_id), (rows = NO_ROWS) =>
    rows.some((m) => m.id === row.id) ? rows : [...rows, row],
  );
}

export function useSendChat() {
  const source = useDataSource();
  const qc = useQueryClient();
  const plantId = usePlant().data?.id;
  return useMutation<AgentMessage, ChatError, string>({
    networkMode: 'always',
    mutationFn: (message) => source.sendChat(plantId!, message),
    onSuccess: (reply) => {
      addChatMessage(qc, reply);
      void qc.invalidateQueries({ queryKey: keys.chat(reply.plant_id) });
      void qc.invalidateQueries({ queryKey: keys.chatUnread(reply.plant_id) });
    },
  });
}
