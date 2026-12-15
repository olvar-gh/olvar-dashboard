import { onlineManager } from '@tanstack/react-query';

import { keys } from '../keys';
import {
  useAgentSettings, useChatUnread, useInsights, useMarkChatRead, useMarkInsightRead, useMood, useUpdateAgentSettings,
} from '../queries/agent';
import { useCareEvents, useCareOverview, useCreateReminder, useLogCare, useReminders } from '../queries/care';
import { useChatHistory } from '../queries/chat';
import { SIGNAL_COALESCE_MS } from '../realtime';
import { DataError } from '../source';
import { advance, renderWithData, settle } from '../testing/render-with-data';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  onlineManager.setOnline(true);
  jest.useRealTimers();
});

function useAgent() {
  return {
    settings: useAgentSettings(), update: useUpdateAgentSettings(), mood: useMood(),
    insights: useInsights(), markInsight: useMarkInsightRead(), unread: useChatUnread(), markRead: useMarkChatRead(),
    care: useCareOverview(), history: useCareEvents(), reminders: useReminders(), schedule: useCreateReminder(),
    log: useLogCare(), chat: useChatHistory(),
  };
}

it('shows pending settings and insight reads immediately and rolls both back on rejection', async () => {
  const { result, source } = await renderWithData(useAgent, { scenario: 'default' });
  await settle(() => !!result.current.settings.data && !!result.current.insights.data);
  let rejectSettings!: (error: Error) => void;
  let rejectInsight!: (error: Error) => void;
  jest.spyOn(source, 'updateAgentSettings').mockImplementationOnce(() =>
    new Promise((_resolve, reject) => { rejectSettings = reject; }));
  jest.spyOn(source, 'markInsightRead').mockImplementationOnce(() =>
    new Promise((_resolve, reject) => { rejectInsight = reject; }));
  result.current.update.mutate({ notify_care: false });
  result.current.markInsight.mutate(1);
  await settle(() => result.current.settings.data?.notify_care === false && result.current.insights.unreadCount === 0);
  rejectSettings(new Error('rejected'));
  rejectInsight(new Error('rejected'));
  await settle(() => result.current.update.isError && result.current.markInsight.isError);
  expect(result.current.settings.data?.notify_care).toBe(true);
  expect(result.current.insights.unreadCount).toBe(1);
});

it('retries a lost response with the original key and does not duplicate realtime events or the streak', async () => {
  const { result, source } = await renderWithData(useAgent, { scenario: 'thirsty' });
  await settle(() => !!result.current.care.data && !!result.current.chat.messages && !!result.current.history.events);
  const card = result.current.chat.messages!.at(-1)!;
  const before = result.current.history.events!.length;
  const original = source.logCare;
  let release!: () => void;
  const save = jest.spyOn(source, 'logCare').mockImplementationOnce(async (...args) => {
    await new Promise<void>((resolve) => { release = resolve; });
    await original(...args);
    throw new DataError('lost response', 'network');
  });
  result.current.log.mutate({ kinds: ['watered'], source_message_id: card.id });
  await settle(() => result.current.history.pending.length === 1 && !!release);
  expect(result.current.chat.messages?.at(-1)?.kind).toBe('care_prompt');
  expect(result.current.care.data?.streak_days).toBe(12);
  release();
  await settle(() => result.current.log.isError && !result.current.history.pending.length);
  result.current.log.retry();
  await settle(() => result.current.log.isSuccess && result.current.mood.data?.mood === 'thriving');
  const key = save.mock.calls[0][1].idempotency_key;
  expect(key).toMatch(/^[a-f0-9-]{36}$/i);
  expect(save.mock.calls[1][1].idempotency_key).toEqual(key);
  expect(result.current.log.data?.replayed).toBe(true);
  expect(result.current.history.events).toHaveLength(before + 1);
  expect(result.current.care.data?.streak_days).toBe(13);
  expect(result.current.chat.messages?.filter((m) => m.kind === 'event')).toHaveLength(1);
});

it('keeps offline reminder variables for explicit retry without silently sending later', async () => {
  const { result, source } = await renderWithData(useAgent, { scenario: 'thirsty' });
  await settle(() => !!result.current.reminders.data && !!result.current.chat.messages);
  const schedule = jest.spyOn(source, 'createReminder');
  const card = result.current.chat.messages!.at(-1)!;
  onlineManager.setOnline(false);
  result.current.schedule.mutate({ source_message_id: card.id, remind_at: '2025-12-08T09:00:00Z' });
  await settle(() => result.current.schedule.isError);
  const input = result.current.schedule.variables;
  expect(result.current.schedule.error).toMatchObject({ code: 'offline' });
  onlineManager.setOnline(true);
  await advance(10);
  expect(schedule).not.toHaveBeenCalled();
  result.current.schedule.retry();
  await settle(() => result.current.schedule.isSuccess && result.current.reminders.data?.length === 1);
  expect(schedule).toHaveBeenCalledWith(source.world.plant.id, input);
});

it('refreshes mood on a reading, insights on change and the unread marker after a successful read', async () => {
  const { result, handlers, source, queryClient } = await renderWithData(useAgent, { scenario: 'unread' });
  await settle(() => !!result.current.mood.data && !!result.current.insights.data && !!result.current.unread.data);
  const getMood = jest.spyOn(source, 'getMood');
  const insights = jest.spyOn(source, 'listInsights');
  handlers[0].onReading();
  handlers[0].onInsight?.(result.current.insights.data![0]);
  await advance(SIGNAL_COALESCE_MS + 10);
  expect(getMood).toHaveBeenCalled();
  expect(insights).toHaveBeenCalled();
  expect(result.current.unread.data?.unread_count).toBe(2);
  result.current.markRead.mutate(source.world.chat.at(-1)!.id);
  await settle(() => result.current.unread.data?.unread_count === 0);
  expect(queryClient.getQueryData(keys.chatUnread(source.world.plant.id))).toMatchObject({ first_unread_id: null });
});
