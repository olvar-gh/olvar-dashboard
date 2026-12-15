import { carePromptState } from '@/domain/care';
import { groupConversationDays } from '@/domain/chat-days';
import { formatTime } from '@/domain/format';
import { localDate } from '@/domain/time';
import { careOverview, parseChatMessage, plantMood } from '../agent-schema';
import { getFixtureScenario } from '../fixtures/scenario';
import { createFixtureSource } from '../source/fixtures';
import type { CareLogInput } from '../types';

const row = {
  id: 12, plant_id: 'p', content: 'Water me?', role: 'plant', created_at: '2025-12-08T15:10:00+09:00',
  trigger: 'mood_change', kind: 'care_prompt',
};
const prompt = {
  title: 'Water me today?', body: 'One glass.', care_kind: 'watered',
  actions: [{ id: 'remind', label: 'At 18:00', remind_at: '2025-12-08T18:00:00+09:00' }],
  suggestions: [{ label: 'Care', action: 'open_care' }],
};

describe('agent messages', () => {
  it('narrows action types and ignores extra fields', () => {
    const message = parseChatMessage({ ...row, payload: { ...prompt, version: 2 } });
    expect(message.kind).toBe('care_prompt');
    expect(message.payload).toEqual(prompt);
  });

  it.each([
    { kind: 'new_kind', payload: prompt },
    { payload: { ...prompt, care_kind: 'swim' } },
    { payload: { ...prompt, actions: [{ id: 'remind', label: 'At 18:00' }] } },
    { payload: { ...prompt, suggestions: [{ action: 'open_url', label: 'Go' }] } },
    { role: 'user', payload: prompt },
    { role: 'user', kind: 'care_logged', payload: { kinds: ['watered'] } },
    { role: 'event', kind: 'event', payload: { label: 'Watered' } },
  ])('keeps the content and role when a card is not safe to render, case %#', (patch) => {
    expect(parseChatMessage({ ...row, ...patch })).toMatchObject({
      kind: 'text', payload: {}, content: row.content, role: patch.role ?? row.role,
    });
  });

  it('reads pre-agent rows and unknown triggers', () => {
    expect(parseChatMessage({ ...row, kind: undefined, trigger: 'future' })).toMatchObject({
      kind: 'text', trigger: null, payload: {},
    });
  });
});

describe('in-memory agent', () => {
  it.each([
    ['default', 'thriving'], ['thirsty', 'thirsty'], ['needs_light', 'needs_light'], ['too_cold', 'too_cold'],
    ['too_warm', 'too_warm'], ['resting', 'resting'], ['uneasy', 'uneasy'], ['offline', 'offline'],
    ['empty', 'thriving'], ['not_paired', 'no_data'], ['unread', 'thriving'],
  ])('uses the design date and returns valid mood and overview rows in %s', async (name, mood) => {
    const source = createFixtureSource({ scenario: getFixtureScenario(name), days: 7 });
    const { plant, now } = source.world;
    expect(localDate(plant.timezone, now)).toBe('2025-12-08');
    expect(source.fixedNow).toEqual(now);
    expect(plantMood.parse(await source.getMood(plant.id)).mood).toBe(mood);
    expect(careOverview.parse(await source.getCareOverview(plant.id)).week).toHaveLength(7);
    if (name === 'not_paired') {
      expect(await source.getDevice(plant.id)).toBeNull();
      expect(await source.getLatestReadings('d', 1)).toEqual([]);
      expect(await source.getStatus(plant.id)).toMatchObject({ overall: 'no_data', device_id: null });
    }
    if (name === 'empty') expect(await source.getChatPage(plant.id, 50)).toEqual([]);
    if (name === 'offline') expect(await source.getLatestReadings('d', 1)).toHaveLength(1);
  });

  it('starts after watering, then appends a user message followed by a delayed reply', async () => {
    expect(getFixtureScenario('bad')).toBe('default');
    const source = createFixtureSource({ scenario: 'default', days: 1, chatDelayMs: 5 });
    const { plant, chat } = source.world;
    expect(formatTime(source.world.now, plant.timezone)).toBe('18:20');
    expect(groupConversationDays(chat, plant.timezone, source.world.now)[0].label).toBe('Today, Mon Dec 8');
    expect(chat.at(-1)?.content).toContain('Direct afternoon sun');
    const card = chat.find((m) => m.kind === 'care_prompt')!;
    expect(carePromptState(card.id, chat, []).state).toBe('logged');
    const pending = source.sendChat(plant.id, ' Hello! ');
    const last = chat.at(-1)!;
    expect(last).toMatchObject({ role: 'user', content: 'Hello!' });
    expect(await pending).toMatchObject({
      trigger: 'reply', reply_to: last.id, payload: { suggestions: [{ action: 'send' }, { action: 'open_mood' }] },
    });
    await expect(source.sendChat(plant.id, ' ')).rejects.toMatchObject({ kind: 'invalid_message' });
  });

  it('replays care once, clears pending reminders, emits the confirmed rows and updates history', async () => {
    const source = createFixtureSource({ scenario: 'thirsty', days: 1 });
    const { plant: { id }, chat } = source.world;
    const card = chat.at(-1)!;
    if (card.kind !== 'care_prompt') throw new Error('Missing prompt');
    const action = card.payload.actions.find((item) => item.id === 'remind')!;
    const input = { source_message_id: card.id, remind_at: action.remind_at, idempotency_key: 'schedule-1' };
    const reminder = await source.createReminder(id, input);
    expect(await source.createReminder(id, input)).toEqual(reminder);
    expect(carePromptState(card.id, chat, await source.listReminders(id))).toEqual({ state: 'reminder', at: input.remind_at });
    const onCareEvent = jest.fn();
    const onChatMessage = jest.fn();
    const stop = source.subscribe({ plantId: id }, {
      onCareEvent, onChatMessage, onReading: jest.fn(), onDevice: jest.fn(), onReconnect: jest.fn(),
    });
    const log: CareLogInput = { kinds: ['moved', 'watered'], source_message_id: card.id, idempotency_key: 'water-001' };
    expect((await source.getCareOverview(id)).streak_days).toBe(12);
    const result = await source.logCare(id, log);
    expect(await source.logCare(id, log)).toEqual({ ...result, replayed: true });
    expect(onCareEvent).toHaveBeenCalledTimes(2);
    expect(onChatMessage).toHaveBeenCalledTimes(3);
    stop();
    expect(result.messages.map((m) => m.kind)).toEqual(['event', 'care_logged', 'text']);
    expect(result.messages[0].content).toBe('Watered and moved, 15:10');
    expect(result.messages.at(-1)?.trigger).toBe('care_thanks');
    expect(carePromptState(card.id, chat, []).state).toBe('logged');
    expect(await source.listReminders(id)).toEqual([]);
    expect(await source.getCareOverview(id)).toMatchObject({ streak_days: 13, last_event: { kind: 'moved' } });
    const [first] = await source.listCareEvents(id, 1);
    const [next] = await source.listCareEvents(id, 1, first);
    expect([first, next]).toEqual([...result.events].reverse());
    expect((await source.getMood(id)).mood).toBe('thriving');
    const quick = await source.logCare(id, { kinds: ['misted'], idempotency_key: 'quick-001' });
    expect(quick.messages.map((m) => m.kind)).toEqual(['event', 'text']);
    expect((await source.getCareOverview(id)).streak_days).toBe(13);
  });

  it('keeps the read marker monotonic and persists settings, insights and subscriptions', async () => {
    const source = createFixtureSource({ scenario: 'unread', days: 1 });
    const { plant: { id }, chat } = source.world;
    const latest = chat.at(-1)!.id;
    expect(await source.getChatUnread(id)).toMatchObject({ unread_count: 2, first_unread_id: latest - 1 });
    await source.markChatRead(id, latest);
    expect(await source.markChatRead(id, latest - 1)).toBe(latest);
    expect((await source.getChatUnread(id)).unread_count).toBe(0);
    const changed = await source.updateAgentSettings(id, { quiet_start: '23:30', notify_care: false });
    expect(changed.quiet_start).toBe('23:30:00');
    expect(await source.getAgentSettings(id)).toEqual(changed);
    await source.updateAgentSettings(id, { quiet_start: '18:00' });
    expect(await source.getMood(id)).toMatchObject({ mood: 'resting', in_quiet_hours: true });
    await source.updateAgentSettings(id, { quiet_start: '07:00' });
    expect(await source.getMood(id)).toMatchObject({ mood: 'thriving', in_quiet_hours: false });
    await source.markInsightRead(1);
    expect((await source.listInsights(id))[0].read_at).toBe(source.fixedNow?.toISOString());
    const registration = await source.registerPush({ platform: 'ios', token: 'AA'.repeat(32) });
    expect(registration.token).toBe('aa'.repeat(32));
    expect(await source.unregisterPush(registration.token)).toBe(true);
    expect(await source.unregisterPush(registration.token)).toBe(false);
  });
});
