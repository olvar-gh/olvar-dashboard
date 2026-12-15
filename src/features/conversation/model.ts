import type { SemanticIconName } from '@/components/icons';
import type { ChatError, ChatMessageRow, CheckInMode, Suggestion } from '@/data';
import { formatNumber } from '@/domain/format';

export const MAX_MESSAGE_CHARS = 1000;

export const ANSWER_TIMEOUT_MS = 60_000;
export const ASK_AGAIN_WINDOW_MS = 2 * 60 * 60_000;

export function answerOverdue(question: { created_at: string }, now: Date): boolean {
  const age = now.getTime() - Date.parse(question.created_at);
  return age >= ANSWER_TIMEOUT_MS && age < ASK_AGAIN_WINDOW_MS;
}

export const RATE_LIMIT_RULE = 'up to 10 messages every 5 minutes and 200 a day';

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function rateLimitText(name: string, secondsLeft: number): string {
  return `${name} needs a breather and answers ${RATE_LIMIT_RULE}. You can ask again in ${formatCountdown(secondsLeft)}.`;
}

export function messageLimitText(length: number): string | null {
  if (length <= MAX_MESSAGE_CHARS) return null;
  return `Messages can be up to ${formatNumber(MAX_MESSAGE_CHARS)} characters. This one has ${formatNumber(length)}.`;
}

export function sendErrorText(name: string, error: ChatError): string {
  switch (error.kind) {
    case 'invalid_message':
      return `Messages can be 1 to ${formatNumber(MAX_MESSAGE_CHARS)} characters.`;
    case 'unauthorized':
      return 'Your session has expired. Sign in again to keep chatting.';
    case 'not_found':
      return 'This plant is no longer on your account.';
    default:
      return `Couldn't reach ${name}. Check your connection and try again.`;
  }
}

export const OFFLINE_TEXT = "You're offline, so your message wasn't sent. It's still in the box; send it when you're back online.";

export const OFFLINE_RETRY_TEXT = "You're offline, so your message wasn't sent. Try again when you're back online.";

export const CARE_OFFLINE_TEXT = "You're offline, so this wasn't saved. Try again when you're back online.";

export function careErrorText(offline: boolean): string {
  return offline ? CARE_OFFLINE_TEXT : "Couldn't save that. Try again.";
}

export function canRetry(error: ChatError): boolean {
  return error.kind === 'failed';
}

export function unansweredQuestion<T extends ChatMessageRow>(messages: readonly T[]): T | null {
  const last = messages.findLast((m) => m.role === 'user' && m.kind !== 'care_logged');
  if (!last) return null;
  return messages.some((m) => m.reply_to === last.id) ? null : last;
}

export function storedRowOf<T extends ChatMessageRow>(messages: readonly T[], text: string, lastIdAtSend: number): T | undefined {
  return messages.find((m) => m.role === 'user' && m.id > lastIdAtSend && m.content === text);
}

export function optimisticVisible(messages: readonly ChatMessageRow[], text: string, lastIdAtSend: number): boolean {
  return !storedRowOf(messages, text, lastIdAtSend);
}

export type ComposerKey = { key: string; shiftKey?: boolean; isComposing?: boolean; keyCode?: number };

export function isSendKey(e: ComposerKey): boolean {
  return e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229;
}

export const suggestionIcon: Record<Suggestion['action'], SemanticIconName> = {
  send: 'sparkle',
  open_care: 'history',
  open_mood: 'leaf',
  open_log_care: 'plus',
};

export type StarterChip = { label: string; icon: SemanticIconName };

export function starterChips(name: string): StarterChip[] {
  return [
    { label: `Hi ${name}!`, icon: 'chat' },
    { label: 'How are you feeling?', icon: 'sparkle' },
    { label: 'What do you need?', icon: 'water' },
  ];
}

export function emptyTitle(name: string): string {
  return `Say hi to ${name}`;
}

export function emptyBody(mode: CheckInMode | undefined): string {
  const next = mode === 'changes_only' ? "I'll message you when something changes." : "I'll check in tomorrow morning.";
  return `No messages yet. ${next} Until then, ask me anything.`;
}

export function latestSuggestions(messages: readonly ChatMessageRow[]): { messageId: number; items: Suggestion[] } | null {
  const last = messages.findLast((m) => m.role !== 'event');
  if (!last || last.role !== 'plant') return null;
  if (last.kind !== 'text' && last.kind !== 'care_prompt') return null;
  const items = last.payload.suggestions ?? [];
  return items.length ? { messageId: last.id, items: items.slice(0, 2) } : null;
}
