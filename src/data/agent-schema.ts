import { z } from 'zod';

export const moodKey = z.enum([
  'thriving', 'thirsty', 'needs_light', 'too_cold', 'too_warm', 'resting', 'uneasy', 'offline', 'no_data',
]);
export const careKind = z.enum(['watered', 'misted', 'fertilised', 'repotted', 'moved']);
export const checkInMode = z.enum(['changes_only', 'morning_evening', 'three_daily']);
const careSource = z.enum(['chat', 'quick_action', 'notification']);
const timestamp = z.iso.datetime({ offset: true });
const id = z.number().int().positive();
const kinds = z.array(careKind).min(1).max(5).refine((items) => new Set(items).size === items.length);
const label = z.string().trim().min(1);

export const suggestion = z.object({
  label: label.max(28),
  action: z.enum(['send', 'open_care', 'open_mood', 'open_log_care']),
});
const text = z.object({
  suggestions: z.array(suggestion).max(2).optional(),
  mood: moodKey.optional(),
  insight_id: id.optional(),
  reminder_id: id.optional(),
  care_event_ids: z.array(id).optional(),
  held_needs: z.array(moodKey).optional(),
});
const prompt = text.extend({
  care_kind: careKind,
  title: label,
  body: label,
  actions: z.array(z.discriminatedUnion('id', [
    z.object({ id: z.literal('log_care'), label }),
    z.object({ id: z.literal('remind'), label, remind_at: timestamp }),
  ])).min(1),
});
const logged = z.object({
  kinds,
  occurred_at: timestamp,
  event_ids: z.array(id).min(1),
  source_message_id: id.nullish(),
});
const event = logged.extend({ label, event_ids: z.array(id).optional() });
const messageContent = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), payload: text }),
  z.object({ kind: z.literal('care_prompt'), payload: prompt }),
  z.object({ kind: z.literal('care_logged'), payload: logged }),
  z.object({ kind: z.literal('event'), payload: event }),
]);
const trigger = z.enum([
  'reply', 'welcome', 'check_in', 'mood_change', 'care_thanks', 'reminder', 'summary', 'insight',
]).nullish().default(null).catch(null);

export const chatMessage = z.object({
  id, plant_id: z.string(), content: z.string(), role: z.string().refine((role) => ['user', 'plant', 'event'].includes(role)),
  created_at: timestamp, reply_to: id.nullish().default(null), based_on_reading_at: timestamp.nullish().default(null),
  model: z.string().nullish().default(null), error: z.string().nullish().default(null),
  tokens_in: z.number().nullish().default(null), tokens_out: z.number().nullish().default(null),
  dedupe_key: z.string().nullish().default(null), trigger, kind: z.unknown().optional(), payload: z.unknown().optional(),
}).transform(({ kind, payload, ...row }) => {
  const parsed = messageContent.safeParse({ kind, payload });
  if (parsed.success && (kind === 'text' || (kind === 'care_prompt' && row.role === 'plant') ||
      (kind === 'care_logged' && row.role === 'user') || (kind === 'event' && row.role === 'event'))) {
    return { ...row, ...parsed.data };
  }
  return { ...row, kind: 'text' as const, payload: {} as z.infer<typeof text> };
});

export function parseChatMessage(row: unknown) {
  return chatMessage.parse(row);
}

export const plantMood = z.object({
  plant_id: z.string(), mood: moodKey, headline: z.string(), detail: z.string(),
  metric: z.enum(['soil', 'light', 'temperature', 'humidity']).nullable(),
  since: timestamp.nullable(), based_on_reading_at: timestamp.nullable(),
  in_quiet_hours: z.boolean(), computed_at: timestamp,
});
const lastEvent = z.object({
  id, kind: careKind, note: z.string().nullable(), occurred_at: timestamp, source: careSource,
});
export const careEvent = lastEvent.extend({
  plant_id: z.string(), source_message_id: id.nullable(), created_at: timestamp,
});
export const careOverview = z.object({
  plant_id: z.string(), timezone: z.string(), today: z.iso.date(),
  streak_days: z.number().int().nonnegative(), streak_since: z.iso.date().nullable(),
  week: z.array(z.object({
    date: z.iso.date(), care_kinds: z.array(careKind), needs_care: z.boolean(),
    streak_ok: z.boolean(), is_today: z.boolean(),
  })).length(7),
  last_event: lastEvent.nullable(), next_water_at: timestamp.nullable(), next_water_hint: z.string(),
  upcoming: z.array(z.object({
    kind: careKind, title: z.string(), due_at: timestamp, hint: z.string(), reason: z.string(),
  })),
  counts_30d: z.record(careKind, z.number().int().nonnegative()),
  last_by_kind: z.record(careKind, timestamp.nullable()),
});
export const reminder = z.object({
  id, plant_id: z.string(), kind: careKind, due_at: timestamp, source_message_id: id.nullable(),
  created_at: timestamp, sent_at: timestamp.nullable(), sent_message_id: id.nullable(), cancelled_at: timestamp.nullable(),
});
export const careResult = z.object({
  replayed: z.boolean(), events: z.array(careEvent), messages: z.array(chatMessage),
});
