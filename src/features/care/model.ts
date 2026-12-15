import type { WeekDay } from '@/components/agent';
import type { CareEvent, CareKind, CareOverview } from '@/data';
import { formatCareKinds, orderedKinds } from '@/domain/care';
import { formatLocalDate, formatTime } from '@/domain/format';
import { localDate, tzOffsetMs } from '@/domain/time';

export const actions: CareKind[] = ['watered', 'misted', 'moved', 'fertilised', 'repotted'];

export function toggleKind(selection: CareKind[], kind: CareKind) {
  return selection.includes(kind) ? selection.filter(item => item !== kind) : orderedKinds([...selection, kind]);
}

export function logLabel(selection: CareKind[]) {
  if (!selection.length) return 'Log care';
  return selection.length === 1 ? `Log ${selection[0]}` : `Log ${selection.length} actions`;
}

const dayMs = 86_400_000;

export function earliestCareTime(now: Date) {
  return new Date(now.getTime() - 7 * dayMs);
}

export function timeError(value: Date | undefined, now: Date) {
  if (!value) return;
  if (!Number.isFinite(value.getTime())) return 'Choose a valid date and time.';
  if (value > now) return 'Choose a time that has already passed.';
  if (value < earliestCareTime(now)) return 'Choose a time within the last 7 days.';
}

export function localInput(date: Date, zone: string) {
  return `${localDate(zone, date)}T${formatTime(date, zone)}`;
}

export function parseLocalInput(value: string, zone: string) {
  const wall = Date.parse(value + ':00Z');
  if (Number.isFinite(wall)) {
    for (const probe of [wall - dayMs, wall + dayMs]) {
      const instant = new Date(wall - tzOffsetMs(zone, probe));
      if (localInput(instant, zone) === value) return instant;
    }
  }
  return new Date(NaN);
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function weekday(date: string) {
  return weekdays[new Date(date).getUTCDay()];
}

export function dayLabel(date: string, today: string) {
  if (date === today) return `Today, ${weekday(date)} ${formatLocalDate(date)}`;
  return `${weekday(date)}, ${formatLocalDate(date, date.slice(0, 4) !== today.slice(0, 4))}`;
}

export function weekDays(week: CareOverview['week']): WeekDay[] {
  return week.map(({ date, care_kinds, is_today, needs_care }) => {
    const label = is_today ? 'Today' : weekday(date);
    const cared = care_kinds.length > 0;
    const description = cared ? formatCareKinds(care_kinds) : needs_care ? 'Needed care' : 'Nothing logged';
    return {
      label: is_today ? label : label[0],
      today: is_today,
      state: cared ? 'cared' : needs_care ? 'needs_care' : 'none',
      accessibilityLabel: `${label}, ${formatLocalDate(date)}, ${description}`,
    };
  });
}

export function nextWater({ next_water_at, next_water_hint, timezone, today }: CareOverview) {
  if (!next_water_at) return next_water_hint;
  const date = localDate(timezone, next_water_at);
  return date <= today ? 'Water today' : `Water around ${dayLabel(date, today)}`;
}

export function lastCare({ last_event, timezone, today }: CareOverview) {
  if (!last_event) return 'No care logged yet';
  const date = localDate(timezone, last_event.occurred_at);
  const when = date === today ? 'today' : dayLabel(date, today);
  return `${formatCareKinds([last_event.kind])} ${when}, ${formatTime(last_event.occurred_at, timezone)}`;
}

const sourceLabels = {
  chat: 'Logged from the chat',
  quick_action: 'Logged from quick actions',
  notification: 'Logged from a notification',
};

export function eventDetails(event: CareEvent) {
  return [event.note, sourceLabels[event.source]].filter(Boolean).join('\n');
}

export function groupByDay(events: CareEvent[], zone: string) {
  const groups = new Map<string, CareEvent[]>();
  for (const event of events) {
    const date = localDate(zone, event.occurred_at);
    const group = groups.get(date);
    if (group) group.push(event);
    else groups.set(date, [event]);
  }
  return Array.from(groups, ([date, rows]) => ({ date, rows }));
}
