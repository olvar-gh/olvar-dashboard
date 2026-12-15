import type { ChatMessageRow, CareEvent, CareKind, Reminder } from '@/data/types';
import { formatTime } from './format';

export const CARE_KINDS = ['watered', 'misted', 'fertilised', 'repotted', 'moved'] as const satisfies readonly CareKind[];

export function orderedKinds(kinds: readonly CareKind[]) {
  return CARE_KINDS.filter((kind) => kinds.includes(kind));
}

export function formatCareKinds(kinds: readonly CareKind[]): string {
  const ordered = orderedKinds(kinds);
  const last = ordered.pop();
  if (!last) return '';
  const text = ordered.length ? `${ordered.join(', ')} and ${last}` : last;
  return text[0].toUpperCase() + text.slice(1);
}

export function careEventLabel(kinds: readonly CareKind[], at: string | Date, timeZone: string) {
  return `${formatCareKinds(kinds)}, ${formatTime(at, timeZone)}`;
}

export function carePromptState(
  messageId: number, messages: readonly ChatMessageRow[], reminders: readonly Reminder[], events: readonly CareEvent[] = [],
) {
  const logged = messages.find((m) => m.kind === 'care_logged' && m.payload.source_message_id === messageId);
  const event = events.find((e) => e.source_message_id === messageId);
  if (logged?.kind === 'care_logged') return { state: 'logged', at: logged.payload.occurred_at } as const;
  if (event) return { state: 'logged', at: event.occurred_at } as const;
  const reminder = reminders.find((r) => r.source_message_id === messageId && !r.sent_at && !r.cancelled_at);
  if (reminder) return { state: 'reminder', at: reminder.due_at } as const;
  return { state: 'open' } as const;
}
