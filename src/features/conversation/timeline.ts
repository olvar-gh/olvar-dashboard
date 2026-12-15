import type { SemanticIconName } from '@/components/icons';
import { careIcon } from '@/components/agent';
import type { CareKind, ChatMessageRow, MoodKey, Reminder } from '@/data';
import { formatCareKinds } from '@/domain/care';
import { basedOnText, groupConversationDays } from '@/domain/chat-days';
import { formatTime } from '@/domain/format';

export const GROUP_GAP_MS = 10 * 60_000;

export type CarePromptView = {
  careKind: CareKind;
  title: string;
  body: string;
  logLabel: string;
  remind: { label: string; remindAt: string } | null;
  state: 'open' | 'logged' | 'reminder';
  loggedTitle: string | null;
  loggedTime: string | null;
  reminderTime: string | null;
};

export type PlantEntry = { message: ChatMessageRow; card: CarePromptView | null };

export type TimelineItem =
  | { type: 'day'; key: string; label: string }
  | { type: 'unread'; key: string; count: number }
  | { type: 'event'; key: string; id: number; label: string; icon: SemanticIconName }
  | { type: 'alert'; key: string; id: number; text: string }
  | { type: 'plant'; key: string; entries: PlantEntry[]; time: string; basis: string | null; mood: MoodKey | null }
  | { type: 'user'; key: string; messages: ChatMessageRow[]; time: string };

export type TimelineOptions = {
  timeZone: string;
  now: Date;
  unread?: { firstId: number; count: number } | null;
  currentMood?: MoodKey | null;
  offlineSince?: string | null;
  reminders?: readonly Reminder[];
};

function messageMood(message: ChatMessageRow): MoodKey | null {
  if (message.kind === 'text' || message.kind === 'care_prompt') return message.payload.mood ?? null;
  return null;
}

function loggedFor(messageId: number, messages: readonly ChatMessageRow[]) {
  const logged = messages.find((m) => m.kind === 'care_logged' && m.payload.source_message_id === messageId);
  return logged?.kind === 'care_logged' ? logged.payload : null;
}

export function remindLabel(remindAt: string, timeZone: string): string {
  return `Remind me at ${formatTime(remindAt, timeZone)}`;
}

export function carePromptView(
  message: ChatMessageRow,
  messages: readonly ChatMessageRow[],
  { timeZone, now, reminders = [] }: Pick<TimelineOptions, 'timeZone' | 'now' | 'reminders'>,
): CarePromptView | null {
  if (message.kind !== 'care_prompt') return null;
  const { payload } = message;
  const log = payload.actions.find((a) => a.id === 'log_care');
  const remindAction = payload.actions.find((a) => a.id === 'remind');
  const remind = remindAction?.id === 'remind' && Date.parse(remindAction.remind_at) > now.getTime()
    ? { label: remindLabel(remindAction.remind_at, timeZone), remindAt: remindAction.remind_at }
    : null;
  const logged = loggedFor(message.id, messages);
  const reminder = reminders.find((r) => r.source_message_id === message.id && !r.sent_at && !r.cancelled_at);
  return {
    careKind: payload.care_kind,
    title: payload.title,
    body: payload.body,
    logLabel: log?.label ?? 'Done',
    remind,
    state: logged ? 'logged' : reminder ? 'reminder' : 'open',
    loggedTitle: logged ? formatCareKinds(logged.kinds) : null,
    loggedTime: logged ? formatTime(logged.occurred_at, timeZone) : null,
    reminderTime: reminder ? formatTime(reminder.due_at, timeZone) : null,
  };
}

export function userMessageText(message: ChatMessageRow): string {
  return message.kind === 'care_logged' ? `Logged, ${formatCareKinds(message.payload.kinds)}` : message.content;
}

function offlineSince(message: ChatMessageRow, latestOfflineId: number | undefined, options: TimelineOptions): string {
  const current = options.currentMood === 'offline' && message.id === latestOfflineId && options.offlineSince;
  return formatTime(current || message.created_at, options.timeZone);
}

export function buildTimeline(messages: readonly ChatMessageRow[], options: TimelineOptions): TimelineItem[] {
  const { timeZone, now, unread } = options;
  const items: TimelineItem[] = [];
  const latestOfflineId = messages.findLast((m) => m.role === 'plant' && messageMood(m) === 'offline')?.id;
  let previous: ChatMessageRow | null = null;
  let current: Extract<TimelineItem, { type: 'plant' | 'user' }> | null = null;

  const close = () => {
    current = null;
  };

  for (const day of groupConversationDays(messages, timeZone, now)) {
    items.push({ type: 'day', key: `day-${day.date}`, label: day.label });
    close();
    previous = null;
    for (const message of day.messages) {
      if (unread && message.id === unread.firstId) {
        items.push({ type: 'unread', key: 'unread', count: unread.count });
        close();
      }
      if (message.role === 'event') {
        const kinds = message.kind === 'event' ? message.payload.kinds : [];
        const label = message.kind === 'event' ? message.payload.label : message.content;
        items.push({ type: 'event', key: `event-${message.id}`, id: message.id, label, icon: careIcon[kinds[0] ?? 'watered'] });
        close();
        previous = message;
        continue;
      }
      const role = message.role === 'user' ? 'user' : 'plant';
      const ownMood = role === 'plant' ? messageMood(message) : null;
      if (role === 'plant' && ownMood === 'offline' && message.trigger === 'mood_change') {
        items.push({
          type: 'alert',
          key: `alert-${message.id}`,
          id: message.id,
          text: `Sensor offline since ${offlineSince(message, latestOfflineId, options)}`,
        });
        close();
      }
      const gap = previous ? Date.parse(message.created_at) - Date.parse(previous.created_at) : Infinity;
      const group = current as Extract<TimelineItem, { type: 'plant' | 'user' }> | null;
      const time = formatTime(message.created_at, timeZone);
      if (group && group.type === role && previous?.role === message.role && gap <= GROUP_GAP_MS) {
        group.time = time;
        if (group.type === 'plant') {
          group.entries.push({ message, card: carePromptView(message, messages, options) });
          group.basis = basedOnText(message.based_on_reading_at, timeZone) ?? group.basis;
        } else {
          group.messages.push(message);
        }
      } else if (role === 'plant') {
        const next: TimelineItem = {
          type: 'plant',
          key: `plant-${message.id}`,
          entries: [{ message, card: carePromptView(message, messages, options) }],
          time,
          basis: basedOnText(message.based_on_reading_at, timeZone),
          mood: ownMood ?? options.currentMood ?? null,
        };
        items.push(next);
        current = next;
      } else {
        const next: TimelineItem = { type: 'user', key: `user-${message.id}`, messages: [message], time };
        items.push(next);
        current = next;
      }
      previous = message;
    }
  }
  return items;
}

export function timelineMessageIds(item: TimelineItem): number[] {
  switch (item.type) {
    case 'plant':
      return item.entries.map((e) => e.message.id);
    case 'user':
      return item.messages.map((m) => m.id);
    case 'event':
    case 'alert':
      return [item.id];
    default:
      return [];
  }
}
