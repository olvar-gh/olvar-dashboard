import type { CareKind } from '@/data';

import { isCarePromptCategory, type PushCategory, type PushPayload } from './payload';

export const ACTION = { logCare: 'LOG_CARE', remind: 'REMIND', open: 'OPEN' } as const;
export type ActionId = (typeof ACTION)[keyof typeof ACTION];

export const LOG_CARE_LABEL = 'Log it';
export const REMIND_LABEL = 'Remind me later';
export const OPEN_CHAT_LABEL = 'Open chat';

export type CategoryAction = { identifier: ActionId; buttonTitle: string };
export type CategoryDefinition = { identifier: PushCategory; actions: CategoryAction[] };

export function categoryDefinitions(): CategoryDefinition[] {
  const logCare: CategoryAction = { identifier: ACTION.logCare, buttonTitle: LOG_CARE_LABEL };
  const remind: CategoryAction = { identifier: ACTION.remind, buttonTitle: REMIND_LABEL };
  const open: CategoryAction = { identifier: ACTION.open, buttonTitle: OPEN_CHAT_LABEL };
  return [
    { identifier: 'CARE_PROMPT_REMIND', actions: [logCare, remind, open] },
    { identifier: 'CARE_PROMPT', actions: [logCare, open] },
    { identifier: 'MESSAGE', actions: [open] },
  ];
}

export type ResponseIntent =
  | { type: 'open'; messageId: number }
  | { type: 'log_care'; messageId: number; kind: CareKind }
  | { type: 'remind'; messageId: number; kind: CareKind; remindAt: string };

export function isFutureInstant(value: string | null, now: Date): value is string {
  if (!value) return false;
  const at = Date.parse(value);
  return Number.isFinite(at) && at > now.getTime();
}

export function responseIntent(actionIdentifier: string, payload: PushPayload, now: Date = new Date()): ResponseIntent {
  const messageId = payload.message_id;
  const kind = payload.care_kind;
  if (!isCarePromptCategory(payload.category) || !kind) return { type: 'open', messageId };
  if (actionIdentifier === ACTION.logCare) return { type: 'log_care', messageId, kind };
  if (actionIdentifier === ACTION.remind && payload.category === 'CARE_PROMPT_REMIND' && isFutureInstant(payload.remind_at, now)) {
    return { type: 'remind', messageId, kind, remindAt: payload.remind_at };
  }
  return { type: 'open', messageId };
}

export function responseKey(notificationId: string, actionIdentifier: string): string {
  return `${notificationId}:${actionIdentifier}`;
}

export function failureText(intent: ResponseIntent): string {
  switch (intent.type) {
    case 'log_care':
      return 'That did not log. Try again from the chat.';
    case 'remind':
      return 'That reminder did not save. Try again from the chat.';
    default:
      return '';
  }
}
