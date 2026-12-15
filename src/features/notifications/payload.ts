import { z } from 'zod';

import type { AgentMessage, ChatMessageRow } from '@/data';

export const PUSH_CATEGORIES = ['CARE_PROMPT', 'CARE_PROMPT_REMIND', 'MESSAGE'] as const;
export type PushCategory = (typeof PUSH_CATEGORIES)[number];
export type CarePromptCategory = Exclude<PushCategory, 'MESSAGE'>;

export function isCarePromptCategory(category: PushCategory): category is CarePromptCategory {
  return category !== 'MESSAGE';
}

const careKind = z.enum(['watered', 'misted', 'fertilised', 'repotted', 'moved']);
const messageId = z.coerce.number().int().positive();

const pushPayload = z.object({
  title: z.string().trim().min(1),
  body: z.string(),
  plant_id: z.string().min(1),
  message_id: messageId,
  category: z.enum(PUSH_CATEGORIES).catch('MESSAGE'),
  trigger: z.string().nullish().catch(null).transform((value) => value ?? null),
  care_kind: careKind.nullish().catch(null).transform((value) => value ?? null),
  remind_at: z.iso.datetime({ offset: true }).nullish().catch(null).transform((value) => value ?? null),
});

export type PushPayload = z.infer<typeof pushPayload>;

export function parsePushPayload(raw: unknown): PushPayload | null {
  const parsed = pushPayload.safeParse(typeof raw === 'string' ? safeJson(raw) : raw);
  if (!parsed.success) return null;
  const payload = parsed.data;
  if (payload.category === 'MESSAGE') return { ...payload, care_kind: null, remind_at: null };
  return payload;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

type NotificationContentLike = {
  title: string | null;
  body: string | null;
  data?: Record<string, unknown> | null;
  categoryIdentifier?: string | null;
};

export type NotificationLike = {
  request: {
    identifier: string;
    content: NotificationContentLike;
    trigger?: unknown;
  };
};

function triggerPayload(trigger: unknown): Record<string, unknown> | null {
  if (!trigger || typeof trigger !== 'object') return null;
  const payload = (trigger as { payload?: unknown }).payload;
  return payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;
}

export function payloadFromNotification(notification: NotificationLike): PushPayload | null {
  const { content, trigger } = notification.request;
  const sources = [content.data, triggerPayload(trigger)];
  for (const source of sources) {
    if (!source) continue;
    const payload = parsePushPayload({
      title: content.title,
      body: content.body ?? '',
      category: content.categoryIdentifier,
      ...source,
    });
    if (payload) return payload;
  }
  return null;
}

export function payloadForMessage(message: AgentMessage, title: string): PushPayload {
  const base = {
    title,
    body: truncateBody(message.content),
    plant_id: message.plant_id,
    message_id: message.id,
    trigger: message.trigger,
  };
  if (message.kind !== 'care_prompt') return { ...base, category: 'MESSAGE', care_kind: null, remind_at: null };
  const remind = message.payload.actions.find((action) => action.id === 'remind');
  const remindAt = remind && 'remind_at' in remind && remind.remind_at ? remind.remind_at : null;
  return {
    ...base,
    category: remindAt ? 'CARE_PROMPT_REMIND' : 'CARE_PROMPT',
    care_kind: message.payload.care_kind,
    remind_at: remindAt,
  };
}

export const PUSH_BODY_LIMIT = 178;

export function truncateBody(text: string): string {
  if (text.length <= PUSH_BODY_LIMIT) return text;
  return text.slice(0, PUSH_BODY_LIMIT - 3).trimEnd() + '...';
}

export function isAgentMessage(message: ChatMessageRow): message is AgentMessage {
  return message.kind !== undefined;
}
