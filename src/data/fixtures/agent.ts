import { careEventLabel, orderedKinds } from '@/domain/care';
import { formatTime } from '@/domain/format';
import { addDays, localDate, startOfLocalDay } from '@/domain/time';
import { parseChatMessage } from '../agent-schema';
import { ChatError, DataError, type DataSource, type LiveHandlers } from '../source';
import type {
  AgentMessage, AgentSettings, CareEvent, CareKind, CareLogResult, CareOverview, Insight,
  PlantMood, PushSubscriptionRow, Reminder,
} from '../types';
import { moodCopy, scenarioMood, suggestions } from './conversation';
import type { FixtureWorld } from './generate';

const DAY = 86_400_000;

function byNewest(a: CareEvent, b: CareEvent) {
  return Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || b.id - a.id;
}

function initialEvents(world: FixtureWorld) {
  const events: CareEvent[] = [];
  if (world.scenario === 'not_paired' || world.scenario === 'empty') return events;
  const { timezone, id: plant_id } = world.plant;
  function add(kind: CareKind, days: number, source_message_id: number | null = null) {
    const date = addDays(localDate(timezone, world.now), -days);
    const occurred_at = new Date(startOfLocalDay(timezone, date).getTime() + (18 * 60 + 5) * 60_000).toISOString();
    events.push({
      id: events.length + 1, plant_id, kind, occurred_at, created_at: occurred_at,
      note: null, source: source_message_id ? 'chat' : 'quick_action', source_message_id,
    });
  }
  add('fertilised', 16);
  add('moved', 6);
  add('watered', 4);
  add('misted', 2);
  const card = world.chat.find((message) => message.kind === 'care_logged');
  if (card?.kind === 'care_logged') add('watered', 0, card.payload.source_message_id);
  return events.reverse();
}

function overview(world: FixtureWorld, events: CareEvent[], now: Date, mood: PlantMood['mood']): CareOverview {
  const { timezone, id: plant_id } = world.plant;
  const today = localDate(timezone, now);
  const last_by_kind: CareOverview['last_by_kind'] = {
    watered: null, misted: null, fertilised: null, repotted: null, moved: null,
  };
  const counts_30d = { watered: 0, misted: 0, fertilised: 0, repotted: 0, moved: 0 };
  for (const event of events) {
    last_by_kind[event.kind] ??= event.occurred_at;
    if (Date.parse(event.occurred_at) >= now.getTime() - 30 * DAY) counts_30d[event.kind]++;
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const care_kinds = orderedKinds(events.filter((e) => localDate(timezone, e.occurred_at) === date).map((e) => e.kind));
    const needs_care = date === today && ['thirsty', 'needs_light', 'too_cold', 'too_warm'].includes(world.scenario);
    return { date, is_today: date === today, care_kinds, needs_care, streak_ok: mood !== 'no_data' };
  });
  const previousStreak = world.scenario === 'empty' || world.scenario === 'not_paired' ? 0 : 12;
  const streak_days = previousStreak + Number(week[6].care_kinds.length > 0);
  const next_water_at = mood === 'offline' || mood === 'no_data' ? null :
    mood === 'thirsty' ? now.toISOString() : new Date(now.getTime() + 4 * DAY).toISOString();
  const next_water_hint = !next_water_at ? 'Check my soil' : mood === 'thirsty' ? 'Today' : 'In about 4 days';
  const upcoming: CareOverview['upcoming'] = [];
  if (next_water_at) upcoming.push({
    kind: 'watered', title: 'Water', due_at: next_water_at, hint: next_water_hint, reason: 'soil_drying',
  });
  if ((mood === 'uneasy' || mood === 'thriving') && !week[6].care_kinds.includes('misted')) {
    const morning = startOfLocalDay(timezone, addDays(today, 2)).getTime() + 9 * 3_600_000;
    upcoming.push({
      kind: 'misted', title: 'Mist my leaves', due_at: mood === 'uneasy' ? now.toISOString() : new Date(morning).toISOString(),
      hint: mood === 'uneasy' ? 'Air is a bit dry' : 'Air is getting drier', reason: 'humidity_low',
    });
  }
  const lastFeed = last_by_kind.fertilised;
  upcoming.push({
    kind: 'fertilised', title: 'Fertilise', due_at: lastFeed ? new Date(Date.parse(lastFeed) + 28 * DAY).toISOString() : now.toISOString(),
    hint: lastFeed ? 'Every 4 weeks' : 'Not logged yet', reason: lastFeed ? 'schedule' : 'not_logged',
  });
  upcoming.sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at));
  return {
    plant_id, timezone, today, week, streak_days, streak_since: streak_days ? addDays(today, 1 - streak_days) : null,
    counts_30d, last_by_kind, last_event: events[0] ?? null, next_water_at, next_water_hint, upcoming,
  };
}

export type FixtureSettingsStore = Pick<Storage, 'getItem' | 'setItem'>;

function storedSettings(store: FixtureSettingsStore | undefined, key: string): Partial<AgentSettings> {
  try {
    const raw = store?.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<AgentSettings>) : {};
  } catch {
    return {};
  }
}

export function fixtureAgent(
  world: FixtureWorld, now: () => Date, requireSession: () => void,
  emit: (fn: (handlers: LiveHandlers) => void) => void, chatDelayMs: number, settingsStore?: FixtureSettingsStore,
) {
  const { plant, chat, scenario } = world;
  const plant_id = plant.id;
  const nowIso = () => now().toISOString();
  let mood = scenarioMood(scenario);
  let settings: AgentSettings = {
    plant_id, check_in_mode: 'morning_evening', quiet_start: '22:00:00', quiet_end: '07:00:00',
    notify_care: true, notify_morning: true, notify_weekly_insight: true, show_on_lock_screen: true, updated_at: nowIso(),
  };
  const settingsKey = `olvar.fixtures.agentSettings.${scenario}`;
  settings = { ...settings, ...storedSettings(settingsStore, settingsKey), plant_id };
  const events = initialEvents(world);
  let eventId = events.length;
  let reminderId = 0;
  let registrationId = 0;
  const reminders = new Map<CareKind, Reminder>();
  const registrations = new Map<string, PushSubscriptionRow>();
  const logs = new Map<string, CareLogResult>();
  const scheduled = new Map<string, Reminder>();
  const today = localDate(plant.timezone, world.now);
  const insights: Insight[] = ['empty', 'not_paired'].includes(scenario) ? [] : [{
    id: 1, plant_id, kind: 'soil_drying', title: 'I dry faster on bright days',
    body: 'My soil dried out faster on sunny afternoons this week. Check it a little earlier on bright days.',
    period_start: addDays(today, -7), period_end: addDays(today, -1), read_at: null,
    message_id: chat.find((m) => m.trigger === 'insight')?.id ?? null,
    created_at: new Date(world.now.getTime() - DAY).toISOString(),
  }];

  function append(role: AgentMessage['role'], content: string, extra: Partial<AgentMessage>) {
    const row = parseChatMessage({
      id: (chat.at(-1)?.id ?? 0) + 1, plant_id, role, content, created_at: nowIso(), kind: 'text', payload: {}, trigger: null,
      ...extra,
    });
    chat.push(row);
    emit((h) => h.onChatMessage(row));
    return row;
  }

  function cardKind(messageId: number) {
    const card = chat.find((m) => m.id === messageId);
    if (card?.kind !== 'care_prompt') throw new DataError('invalid_source_message', '22023');
    return card.payload.care_kind;
  }

  return {
    async getMood() {
      requireSession();
      const based_on_reading_at = world.readings.at(-1)?.recorded_at ?? null;
      const time = formatTime(now(), plant.timezone) + ':00';
      const { quiet_start: start, quiet_end: end } = settings;
      const in_quiet_hours = start < end ? time >= start && time < end : start > end && (time >= start || time < end);
      const currentMood = mood === 'thriving' || mood === 'resting' ? (in_quiet_hours ? 'resting' : 'thriving') : mood;
      const [headline, detail, metric] = moodCopy[currentMood];
      return {
        plant_id, mood: currentMood, headline, detail, metric, in_quiet_hours, based_on_reading_at,
        since: based_on_reading_at ? new Date(Date.parse(based_on_reading_at) - 60_000).toISOString() : null,
        computed_at: nowIso(),
      };
    },

    async getAgentSettings() {
      requireSession();
      return { ...settings };
    },

    async updateAgentSettings(_plantId, patch) {
      requireSession();
      const next = { ...settings, ...patch, updated_at: nowIso() };
      for (const key of ['quiet_start', 'quiet_end'] as const) {
        if (!/^([01]\d|2[0-3]):[0-5]\d(:00)?$/.test(next[key])) throw new DataError('invalid_time', '22023');
        next[key] = next[key].slice(0, 5) + ':00';
      }
      settings = next;
      settingsStore?.setItem(settingsKey, JSON.stringify(settings));
      return { ...settings };
    },

    async listInsights() {
      requireSession();
      return [...insights];
    },

    async markInsightRead(id) {
      requireSession();
      const index = insights.findIndex((insight) => insight.id === id);
      if (index < 0) throw new DataError('insight_not_found', 'P0002');
      if (!insights[index].read_at) {
        insights[index] = { ...insights[index], read_at: nowIso() };
        emit((h) => h.onInsight?.(insights[index]));
      }
      return insights[index];
    },

    async getChatUnread() {
      requireSession();
      const last_read_id = plant.chat_last_read_id;
      const unread = chat.filter((m) => m.role === 'plant' && m.id > (last_read_id ?? 0));
      return { plant_id, last_read_id, first_unread_id: unread[0]?.id ?? null, unread_count: unread.length };
    },

    async markChatRead(_plantId, id) {
      requireSession();
      if (!chat.some((m) => m.id === id)) throw new DataError('message_not_found', '22023');
      plant.chat_last_read_id = Math.max(id, plant.chat_last_read_id ?? 0);
      return plant.chat_last_read_id;
    },

    async getCareOverview() {
      requireSession();
      return overview(world, events, now(), mood);
    },

    async listCareEvents(_plantId, limit, before) {
      requireSession();
      return events.filter((e) => !before || Date.parse(e.occurred_at) < Date.parse(before.occurred_at) ||
        (Date.parse(e.occurred_at) === Date.parse(before.occurred_at) && e.id < before.id)).slice(0, limit);
    },

    async listReminders() {
      requireSession();
      return [...reminders.values()].sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at));
    },

    async createReminder(_plantId, input) {
      requireSession();
      const saved = scheduled.get(input.idempotency_key);
      if (saved) return saved;
      const { source_message_id, remind_at: due_at } = input;
      const kind = cardKind(source_message_id);
      const delay = Date.parse(due_at) - now().getTime();
      if (!(delay > 0 && delay <= 2 * DAY)) throw new DataError('invalid_remind_at', '22023');
      const row: Reminder = {
        id: ++reminderId, plant_id, source_message_id, due_at, kind: input.kind ?? kind, created_at: nowIso(),
        sent_at: null, sent_message_id: null, cancelled_at: null,
      };
      reminders.set(row.kind, row);
      scheduled.set(input.idempotency_key, row);
      return row;
    },

    async logCare(_plantId, input) {
      requireSession();
      const previous = logs.get(input.idempotency_key);
      if (previous) return { ...previous, replayed: true };
      if (!/^.{8,64}$/.test(input.idempotency_key)) throw new DataError('invalid_idempotency_key', '22023');
      const kinds = orderedKinds(input.kinds);
      if (!kinds.length || kinds.length !== input.kinds.length) throw new DataError('invalid_kinds', '22023');
      const source_message_id = input.source_message_id ?? null;
      if (source_message_id != null) cardKind(source_message_id);
      const note = input.note?.trim() || null;
      if (note && note.length > 200) throw new DataError('invalid_note', '22023');
      const created_at = nowIso();
      const when = Date.parse(input.occurred_at ?? created_at);
      const age = Date.parse(created_at) - when;
      if (!(age >= -60_000 && age <= 7 * DAY)) throw new DataError('invalid_occurred_at', '22023');
      const occurred_at = new Date(Math.min(when, Date.parse(created_at))).toISOString();
      const source = input.source ?? (source_message_id ? 'chat' : 'quick_action');
      const added = kinds.map((kind) => ({
        id: ++eventId, plant_id, kind, occurred_at, created_at, source, source_message_id, note,
      }));
      events.push(...added);
      events.sort(byNewest);
      for (const kind of kinds) reminders.delete(kind);
      if (mood === 'thirsty' && kinds.includes('watered')) mood = 'thriving';
      for (const event of added) emit((h) => h.onCareEvent?.(event));
      const event_ids = added.map((e) => e.id);
      const label = careEventLabel(kinds, occurred_at, plant.timezone);
      const payload = { kinds, occurred_at, event_ids };
      const messages = [append('event', label, { kind: 'event', payload: { ...payload, label } })];
      if (source_message_id != null) {
        messages.push(append('user', 'Logged: ' + kinds.join(', '), {
          kind: 'care_logged', payload: { ...payload, source_message_id },
        }));
      }
      const streak = overview(world, events, now(), mood).streak_days;
      const thanks = streak > 1 ? `Thank you! That's ${streak} days in a row.` : 'Thank you for taking care of me!';
      messages.push(append('plant', thanks, {
        trigger: 'care_thanks', payload: { care_event_ids: event_ids, suggestions, mood },
      }));
      const result = { events: added, messages, replayed: false };
      logs.set(input.idempotency_key, result);
      return result;
    },

    async sendChat(_plantId, message) {
      requireSession();
      const text = message.trim();
      if (!text || text.length > 1000) throw new ChatError('invalid_message', 'invalid_message');
      const asked = append('user', text, {});
      await new Promise((resolve) => setTimeout(resolve, chatDelayMs));
      const reply = mood === 'thriving' ? "I'm comfortable right now. My soil is moist and the light is gentle." :
        moodCopy[mood][1] + '.';
      return append('plant', 'Thanks for asking! ' + reply, {
        trigger: 'reply', reply_to: asked.id, based_on_reading_at: world.readings.at(-1)?.recorded_at ?? null,
        payload: { mood, suggestions: [
          { action: 'send', label: 'When do I need water?' }, { action: 'open_mood', label: 'Show my readings' },
        ] },
      });
    },

    async registerPush(input) {
      requireSession();
      const token = input.platform === 'ios' ? input.token.toLowerCase() : input.token;
      const previous = registrations.get(token);
      const row: PushSubscriptionRow = {
        id: previous?.id ?? ++registrationId, token, platform: input.platform, owner_id: plant.owner_id!,
        keys: input.platform === 'web' ? input.keys : {}, disabled_at: null,
        created_at: previous?.created_at ?? nowIso(), last_seen_at: nowIso(),
      };
      registrations.set(token, row);
      return row;
    },

    async unregisterPush(token) {
      requireSession();
      return registrations.delete(token) || registrations.delete(token.toLowerCase());
    },
  } satisfies Partial<DataSource>;
}
