import { careEventLabel, formatCareKinds } from '../care';
import { groupChatDays } from '../chat-days';
import { moodStyle } from '../mood-style';
import { updatedText } from '../relative-time';

it('uses only the design token and semantic icon for a mood', () => {
  expect(moodStyle('thirsty')).toEqual({ color: 'data/water', icon: 'water' });
  expect(moodStyle('offline')).toEqual({ color: 'text/tertiary', icon: 'offline' });
  expect(moodStyle(undefined)).toEqual(moodStyle('no_data'));
});

it('formats canonical kinds in the plant time zone', () => {
  expect(formatCareKinds(['moved', 'misted', 'watered', 'moved'])).toBe('Watered, misted and moved');
  expect(careEventLabel(['moved', 'watered'], '2025-12-08T09:05:00Z', 'Asia/Seoul')).toBe('Watered and moved, 18:05');
});

it('formats the reading age without negative ages', () => {
  const now = new Date('2025-12-08T09:20:00Z');
  expect(updatedText('2025-12-08T09:18:00Z', now)).toBe('Updated 2 min ago');
  expect(updatedText('2025-12-08T09:20:03Z', now)).toBe('Updated just now');
  expect(updatedText(null, now)).toBeNull();
});

it('groups system and care messages in id order at local midnight', () => {
  const messages = [
    { id: 3, role: 'plant', kind: 'text', content: 'Thanks', created_at: '2025-12-08T15:00:00Z' },
    { id: 1, role: 'event', kind: 'event', content: 'Watered', created_at: '2025-12-08T14:59:00Z' },
    { id: 2, role: 'user', kind: 'care_logged', content: 'Logged', created_at: '2025-12-08T15:00:01Z' },
  ];
  const days = groupChatDays(messages, 'Asia/Seoul', new Date('2025-12-08T15:00:01Z'));
  expect(days.map((d) => [d.label, d.messages.map((m) => m.id)])).toEqual([['Yesterday', [1]], ['Today', [2, 3]]]);
  expect(days[1].firstUserMessage).toBeNull();
});
