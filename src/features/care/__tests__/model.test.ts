import type { CareEvent } from '@/data';

import {
  actions, dayLabel, eventDetails, groupByDay, localInput, logLabel, parseLocalInput, timeError, toggleKind, weekDays,
} from '../model';

it('toggles distinct kinds in server order and labels empty, single and multiple selections', () => {
  expect(logLabel([])).toBe('Log care');
  for (const kind of actions) expect(logLabel([kind])).toBe(`Log ${kind}`);
  const both = toggleKind(['moved'], 'watered');
  expect(both).toEqual(['watered', 'moved']);
  expect(logLabel(both)).toBe('Log 2 actions');
  expect(logLabel(actions)).toBe('Log 5 actions');
  expect(toggleKind(both, 'moved')).toEqual(['watered']);
  expect(toggleKind(['watered'], 'watered')).toEqual([]);
});

it('accepts now and exactly seven days ago, rejects a millisecond outside the window', () => {
  const now = new Date('2025-12-08T09:20:00Z');
  expect(timeError(undefined, now)).toBeUndefined();
  expect(timeError(now, now)).toBeUndefined();
  expect(timeError(new Date('2025-12-01T09:20:00Z'), now)).toBeUndefined();
  expect(timeError(new Date('2025-12-01T09:19:59.999Z'), now)).toMatch(/7 days/);
  expect(timeError(new Date('2025-12-08T09:20:00.001Z'), now)).toMatch(/passed/);
  expect(timeError(parseLocalInput('', 'UTC'), now)).toMatch(/valid/);
});

it('round trips the plant wall clock and rejects nonexistent dates and spring gaps', () => {
  const instant = new Date('2025-12-07T17:05:00Z');
  expect(localInput(instant, 'Asia/Seoul')).toBe('2025-12-08T02:05');
  expect(parseLocalInput('2025-12-08T02:05', 'Asia/Seoul')).toEqual(instant);
  expect(parseLocalInput('2025-02-29T02:05', 'Asia/Seoul').getTime()).toBeNaN();
  expect(parseLocalInput('2025-03-09T02:05', 'America/New_York').getTime()).toBeNaN();
  expect(parseLocalInput('2025-11-02T01:05', 'America/New_York').toISOString()).toBe('2025-11-02T05:05:00.000Z');
});

it('joins pages across local midnight while preserving the cursor order for tied times', () => {
  const event: CareEvent = {
    id: 3, kind: 'watered', note: 'One glass', source: 'chat', source_message_id: 7, plant_id: 'p',
    occurred_at: '2025-12-07T15:00:00Z', created_at: '2025-12-07T15:00:00Z',
  };
  const secondPage: CareEvent[] = [
    { ...event, id: 2, kind: 'moved' },
    { ...event, id: 1, occurred_at: '2025-12-07T14:59:00Z' },
  ];
  const groups = groupByDay([event, ...secondPage], 'Asia/Seoul');
  expect(groups.map(g => [g.date, g.rows.map(e => e.id)])).toEqual([['2025-12-08', [3, 2]], ['2025-12-07', [1]]]);
  expect(dayLabel(groups[0].date, '2025-12-08')).toBe('Today, Mon Dec 8');
  expect(dayLabel(groups[1].date, '2025-12-08')).toBe('Sun, Dec 7');
  expect(eventDetails(event)).toBe('One glass\nLogged from the chat');
  expect(groupByDay([], 'Asia/Seoul')).toEqual([]);
});

it('marks today and distinguishes unmet care from a recorded action and a quiet day', () => {
  const today = { date: '2025-12-08', is_today: true, needs_care: true, streak_ok: true, care_kinds: [] };
  const days = weekDays([
    { ...today, date: '2025-12-06', is_today: false, needs_care: false },
    { ...today, date: '2025-12-07', is_today: false, care_kinds: ['watered'] },
    today,
  ]);
  expect(days.map(d => d.state)).toEqual(['none', 'cared', 'needs_care']);
  expect(days[2]).toMatchObject({ label: 'Today', today: true });
  expect(days[1].accessibilityLabel).toContain('Watered');
});
