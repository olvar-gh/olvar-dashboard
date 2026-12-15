import type { ChatMessageRow } from '@/data/types';
import { formatLocalDate, formatTime, truncate } from './format';
import { addDays, localDate, type LocalDate } from './time';

export type ChatMessage = {
  id: number;
  role: string;
  kind?: string;
  content: string;
  created_at: string;
  reply_to?: number | null;
  error?: string | null;
  based_on_reading_at?: string | null;
};

export type ChatDay<M extends ChatMessage = ChatMessage> = {
  date: LocalDate;
  label: string;
  firstUserMessage: M | null;
  preview: string;
  messages: M[];
};

const PREVIEW_CHARS = 80;

function byTime(a: ChatMessage, b: ChatMessage): number {
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime() || a.id - b.id;
}

export function dayLabel(date: LocalDate, timeZone: string, now: Date): string {
  const today = localDate(timeZone, now);
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  return formatLocalDate(date, date.slice(0, 4) !== today.slice(0, 4));
}

export function orderWithReplies<M extends ChatMessage>(messages: readonly M[]): M[] {
  const sorted = [...messages].sort(byTime);
  const present = new Set(sorted.map((m) => m.id));
  const replies = new Map<number, M[]>();
  for (const m of sorted) {
    if (m.role === 'plant' && m.reply_to != null && present.has(m.reply_to)) {
      const list = replies.get(m.reply_to) ?? [];
      list.push(m);
      replies.set(m.reply_to, list);
    }
  }
  const out: M[] = [];
  for (const m of sorted) {
    if (m.role === 'plant' && m.reply_to != null && present.has(m.reply_to)) continue;
    out.push(m, ...(replies.get(m.id) ?? []));
  }
  return out;
}

export function groupChatDays<M extends ChatMessage>(messages: readonly M[], timeZone: string, now: Date): ChatDay<M>[] {
  const days = new Map<LocalDate, M[]>();
  const agent = messages.some((m) => m.kind != null);
  for (const m of [...messages].sort(agent ? (a, b) => a.id - b.id : byTime)) {
    const date = localDate(timeZone, m.created_at);
    const list = days.get(date) ?? [];
    list.push(m);
    days.set(date, list);
  }
  return [...days.entries()].map(([date, list]) => {
    const firstUserMessage = list.find((m) => m.role === 'user' && m.kind !== 'care_logged') ?? null;
    return {
      date,
      label: dayLabel(date, timeZone, now),
      firstUserMessage,
      preview: truncate((firstUserMessage ?? list[0]).content, PREVIEW_CHARS),
      messages: agent ? list : orderWithReplies(list),
    };
  });
}

export function basedOnText(basedOnReadingAt: string | null | undefined, timeZone: string): string | null {
  return basedOnReadingAt ? `Based on readings from ${formatTime(basedOnReadingAt, timeZone)}` : null;
}

export function groupConversationDays<M extends ChatMessageRow>(messages: readonly M[], timeZone: string, now: Date) {
  return groupChatDays(messages, timeZone, now).map((day) => {
    const weekday = new Date(day.date + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const prefix = day.label === 'Today' || day.label === 'Yesterday' ? day.label + ', ' : '';
    const includeYear = day.date.slice(0, 4) !== localDate(timeZone, now).slice(0, 4);
    return { ...day, label: prefix + weekday + ' ' + formatLocalDate(day.date, includeYear) };
  });
}
