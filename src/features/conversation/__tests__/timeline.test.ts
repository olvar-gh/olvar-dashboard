import { parseChatMessage, type ChatMessageRow, type Reminder } from '@/data';
import { conversation } from '@/data/fixtures/conversation';
import { fixtureClock } from '@/data/fixtures/scenario';
import { startOfLocalDay } from '@/domain/time';

import { burstIndex, cardProps } from '../MessageList';
import { buildTimeline, carePromptView, GROUP_GAP_MS, userMessageText, type TimelineItem } from '../timeline';

const TZ = 'Asia/Seoul';
const day = startOfLocalDay(TZ, '2025-12-08').getTime();
const at = (daysAgo: number, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return day - daysAgo * 86_400_000 + (h * 60 + m) * 60_000;
};
const now = fixtureClock('default', TZ);

function scenario(name: Parameters<typeof conversation>[1]) {
  return conversation('plant', name, at);
}

function kinds(items: TimelineItem[]) {
  return items.map((item) => item.type);
}

function message(id: number, role: string, hhmm: string, extra: Record<string, unknown> = {}): ChatMessageRow {
  return parseChatMessage({
    id, plant_id: 'plant', role, content: `m${id}`, created_at: new Date(at(0, hhmm)).toISOString(),
    kind: 'text', payload: {}, trigger: role === 'plant' ? 'reply' : null, ...extra,
  });
}

describe('conversation timeline', () => {
  it('builds the full day of the default scenario like the Figma frame', () => {
    const items = buildTimeline(scenario('default'), { timeZone: TZ, now, currentMood: 'thriving' });
    expect(kinds(items)).toEqual(['day', 'plant', 'user', 'plant', 'event', 'user', 'plant', 'user', 'plant']);
    expect(items[0]).toMatchObject({ type: 'day', label: 'Today, Mon Dec 8' });
  });

  it('groups consecutive plant messages under one avatar and stamps the last time', () => {
    const [, checkIn] = buildTimeline(scenario('default'), { timeZone: TZ, now });
    expect(checkIn).toMatchObject({ type: 'plant', time: '07:42' });
    expect(checkIn.type === 'plant' && checkIn.entries.map((e) => e.message.content)).toEqual([
      'Good morning! The sun is coming up and I can feel it on my leaves.',
      "My soil is still moist, so there's nothing to do for me today.",
    ]);
  });

  it('splits a group after a long pause, an event row or the other sender', () => {
    const rows = [
      message(1, 'plant', '07:00'),
      message(2, 'plant', '07:05'),
      message(3, 'plant', '07:30'),
      message(4, 'user', '07:31'),
      message(5, 'plant', '07:32'),
    ];
    expect(GROUP_GAP_MS).toBe(600_000);
    const groups = buildTimeline(rows, { timeZone: TZ, now }).filter((i) => i.type === 'plant');
    expect(groups.map((g) => g.type === 'plant' && g.entries.length)).toEqual([2, 1, 1]);
  });

  it('shows a logged prompt as the Logged card and the care_logged receipt on the user side at its own position', () => {
    const rows = scenario('default');
    const items = buildTimeline(rows, { timeZone: TZ, now });
    const prompt = items.find((i) => i.type === 'plant' && i.entries.some((e) => e.card));
    const card = prompt?.type === 'plant' ? prompt.entries[0].card : null;
    expect(card).toMatchObject({ state: 'logged', loggedTitle: 'Watered', loggedTime: '18:05', title: 'Water me today?' });
    const eventIndex = items.findIndex((i) => i.type === 'event');
    expect(items[eventIndex]).toMatchObject({ label: 'Watered, 18:05', icon: 'water' });
    const receipt = items[eventIndex + 1];
    expect(receipt.type === 'user' && receipt.messages.map((m) => m.kind)).toEqual(['care_logged']);
    expect(receipt).toMatchObject({ time: '18:05' });
    expect(receipt.type === 'user' && userMessageText(receipt.messages[0])).toBe('Logged, Watered');
  });

  it('keeps the receipt when its prompt is paged out, and the prompt logged when both are loaded', () => {
    const receipt = message(9, 'user', '18:05', {
      kind: 'care_logged', content: 'Logged: watered, moved',
      payload: { kinds: ['watered', 'moved'], occurred_at: new Date(at(0, '18:05')).toISOString(), event_ids: [4, 5], source_message_id: 1 },
    });
    const items = buildTimeline([receipt], { timeZone: TZ, now });
    expect(kinds(items)).toEqual(['day', 'user']);
    const user = items[1];
    expect(user.type === 'user' && userMessageText(user.messages[0])).toBe('Logged, Watered and moved');
    const prompt = message(1, 'plant', '09:02', {
      kind: 'care_prompt', trigger: 'mood_change',
      payload: { care_kind: 'watered', title: 'Water me today?', body: 'About one glass.', actions: [{ id: 'log_care', label: 'I watered you' }] },
    });
    const both = buildTimeline([prompt, receipt], { timeZone: TZ, now });
    expect(kinds(both)).toEqual(['day', 'plant', 'user']);
    const card = both[1].type === 'plant' ? both[1].entries[0].card : null;
    expect(card).toMatchObject({ state: 'logged', loggedTitle: 'Watered and moved', loggedTime: '18:05' });
  });

  it('keeps the thirsty prompt open with its reminder action until 18:00', () => {
    const rows = scenario('thirsty');
    const prompt = rows.find((m) => m.kind === 'care_prompt')!;
    const thirstyNow = fixtureClock('thirsty', TZ);
    const view = carePromptView(prompt, rows, { timeZone: TZ, now: thirstyNow });
    expect(view).toMatchObject({ state: 'open', logLabel: 'I watered you', remind: { label: 'Remind me at 18:00' } });
    expect(carePromptView(prompt, rows, { timeZone: TZ, now: new Date(at(0, '18:30')) })?.remind).toBeNull();
  });

  it('names the reminder time in the current plant zone, matching the confirmation', () => {
    const rows = scenario('thirsty');
    const prompt = rows.find((m) => m.kind === 'care_prompt')!;
    const thirstyNow = fixtureClock('thirsty', TZ);
    const london = carePromptView(prompt, rows, { timeZone: 'Europe/London', now: thirstyNow })!;
    const remindAt = london.remind!.remindAt;
    const londonTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(remindAt));
    expect(london.remind!.label).toBe(`Remind me at ${londonTime}`);
    const due = { id: 1, plant_id: prompt.plant_id, kind: 'watered', due_at: remindAt, source_message_id: prompt.id, sent_at: null, cancelled_at: null, created_at: remindAt };
    const confirmed = carePromptView(prompt, rows, { timeZone: 'Europe/London', now: thirstyNow, reminders: [due as never] })!;
    expect(confirmed.reminderTime).toBe(londonTime);
    expect(carePromptView(prompt, rows, { timeZone: TZ, now: thirstyNow })!.remind!.label).toBe('Remind me at 18:00');
  });

  it('confirms a pending reminder for the prompt', () => {
    const rows = scenario('thirsty');
    const prompt = rows.find((m) => m.kind === 'care_prompt')!;
    const reminder = {
      id: 1, plant_id: 'plant', kind: 'watered', due_at: new Date(at(0, '18:00')).toISOString(), source_message_id: prompt.id,
      created_at: '', sent_at: null, sent_message_id: null, cancelled_at: null,
    } as Reminder;
    const view = carePromptView(prompt, rows, { timeZone: TZ, now: fixtureClock('thirsty', TZ), reminders: [reminder] })!;
    expect(view).toMatchObject({ state: 'reminder', reminderTime: '18:00' });
    expect(cardProps(view, undefined, (t) => t)).toMatchObject({ state: 'ask', remindLabel: 'Reminder set for 18:00', reminderSet: true });
  });

  it('turns a card to Logged at once while the log is in flight, and back with an error', () => {
    const rows = scenario('thirsty');
    const prompt = rows.find((m) => m.kind === 'care_prompt')!;
    const view = carePromptView(prompt, rows, { timeZone: TZ, now: fixtureClock('thirsty', TZ) })!;
    const time = (iso: string) => iso.slice(11, 16);
    expect(cardProps(view, { state: 'logged', at: '2025-12-08T06:10:00.000Z' }, time)).toMatchObject({
      state: 'logged', loggedTitle: 'Watered', loggedTime: '06:10',
    });
    expect(cardProps(view, { state: 'error', message: 'Nope' }, time)).toMatchObject({ state: 'ask', error: 'Nope' });
  });

  it('puts the unread divider before the first unread message and breaks the group there', () => {
    const rows = scenario('unread');
    const firstUnread = rows.at(-2)!.id;
    const items = buildTimeline(rows, { timeZone: TZ, now, unread: { firstId: firstUnread, count: 2 } });
    const index = items.findIndex((i) => i.type === 'unread');
    expect(items[index]).toMatchObject({ count: 2 });
    expect(items[index - 1].type).toBe('plant');
    const after = items[index + 1];
    expect(after.type === 'plant' && after.entries.map((e) => e.message.id)).toEqual([firstUnread, firstUnread + 1]);
  });

  it('adds the sensor offline row before the offline mood message', () => {
    const rows = scenario('offline');
    const since = new Date(at(0, '17:55')).toISOString();
    const items = buildTimeline(rows, { timeZone: TZ, now, currentMood: 'offline', offlineSince: since });
    const alert = items.findIndex((i) => i.type === 'alert');
    expect(items[alert]).toMatchObject({ text: 'Sensor offline since 17:55' });
    expect(items[alert + 1]).toMatchObject({ type: 'plant', mood: 'offline' });
  });

  it('colours each avatar dot with the mood the message names, else the current mood', () => {
    const items = buildTimeline(scenario('default'), { timeZone: TZ, now, currentMood: 'thriving' });
    const moods = items.filter((i) => i.type === 'plant').map((i) => i.type === 'plant' && i.mood);
    expect(moods).toEqual(['thriving', 'thirsty', 'thriving', 'thriving']);
  });

  it('notes the readings a reply was based on', () => {
    const rows = [message(1, 'plant', '18:20', { based_on_reading_at: new Date(at(0, '18:18')).toISOString() })];
    expect(buildTimeline(rows, { timeZone: TZ, now })[1]).toMatchObject({ basis: 'Based on readings from 18:18' });
  });

  it('labels earlier days with the weekday', () => {
    const rows = [message(1, 'plant', '07:00', { created_at: new Date(at(1, '07:00')).toISOString() }), message(2, 'plant', '07:00')];
    const days = buildTimeline(rows, { timeZone: TZ, now }).filter((i) => i.type === 'day');
    expect(days.map((d) => d.type === 'day' && d.label)).toEqual(['Yesterday, Sun Dec 7', 'Today, Mon Dec 8']);
  });

  it('staggers a burst of plant messages after the last thing you said', () => {
    const rows = [message(1, 'user', '07:00'), message(2, 'plant', '07:01'), message(3, 'event', '07:01', { kind: 'event', payload: { label: 'Watered, 07:01', kinds: ['watered'], occurred_at: new Date(at(0, '07:01')).toISOString() } }), message(4, 'plant', '07:02')];
    expect([2, 3, 4].map((id) => burstIndex(rows, id))).toEqual([0, 1, 2]);
  });
});
