import type { z } from 'zod';

import type {
  careEvent, careKind, careOverview, careResult, chatMessage, checkInMode, moodKey, plantMood, reminder, suggestion,
} from './agent-schema';
import type { OfflinePeriodRow } from '@/domain/timeline-events';
import type { Database, Json } from './database.types';

type PublicTables = Database['public']['Tables'];
type PublicViews = Database['public']['Views'];

export type { Json, OfflinePeriodRow };

export type Plant = PublicTables['plants']['Row'];
export type PlantProfile = PublicTables['plant_profiles']['Row'];
export type Device = PublicTables['devices']['Row'];
export type Gateway = PublicTables['gateways']['Row'];
export type Reading = PublicViews['readings_v']['Row'];
export type HourlyRow = PublicViews['readings_hourly_v']['Row'];
export type DailyRow = PublicViews['readings_daily_v']['Row'];
export type PlantStatus = PublicViews['plant_status_v']['Row'];
export type MoodKey = z.infer<typeof moodKey>;
export type PlantMood = z.infer<typeof plantMood>;
export type CareKind = z.infer<typeof careKind>;
export type CareEvent = z.infer<typeof careEvent>;
export type CareOverview = z.infer<typeof careOverview>;
export type CareCursor = Pick<CareEvent, 'occurred_at' | 'id'>;
export type Reminder = z.infer<typeof reminder>;
export type CheckInMode = z.infer<typeof checkInMode>;
export type AgentSettings = PublicTables['agent_settings']['Row'] & { check_in_mode: CheckInMode };
export type AgentSettingsPatch = Partial<Omit<AgentSettings, 'plant_id' | 'updated_at'>>;
export type Insight = PublicTables['insights']['Row'];
export type ChatUnread = PublicViews['chat_unread_v']['Row'] & { unread_count: number };
export type PushRegistration =
  | { platform: 'ios'; token: string }
  | { platform: 'web'; token: string; keys: { p256dh: string; auth: string } };
export type PushSubscriptionRow = PublicTables['push_subscriptions']['Row'];
export type Suggestion = z.infer<typeof suggestion>;
export type AgentMessage = z.infer<typeof chatMessage>;
export type ChatTrigger = NonNullable<AgentMessage['trigger']>;
export type CarePrompt = Extract<AgentMessage, { kind: 'care_prompt' }>['payload'];
export type ChatMessageRow = AgentMessage | (
  Omit<PublicTables['chat_messages']['Row'], 'kind' | 'payload' | 'trigger' | 'dedupe_key'> &
  { kind?: undefined; payload?: undefined; trigger?: undefined; dedupe_key?: undefined }
);

export type CareLogInput = {
  kinds: CareKind[];
  occurred_at?: string;
  note?: string | null;
  source?: CareEvent['source'];
  source_message_id?: number | null;
  idempotency_key: string;
};
export type ReminderInput = {
  remind_at: string;
  source_message_id: number;
  kind?: CareKind;
  idempotency_key: string;
};
export type CareLogResult = z.infer<typeof careResult>;

export type PlantWithProfile = Plant & {
  profile: Pick<PlantProfile, 'id' | 'common_name' | 'scientific_name' | 'thresholds'>;
};

export type PlantPatch = Partial<Pick<Plant, 'nickname' | 'location' | 'timezone' | 'threshold_overrides'>>;

export type ReadingColumn = 'temperature_c' | 'humidity_pct' | 'lux' | 'soil_raw';

export type ThresholdKey = 'critical_low' | 'low' | 'ok_low' | 'ok_high' | 'high' | 'critical_high';
export type ThresholdMetric = 'temperature_c' | 'humidity_pct' | 'lux' | 'soil_pct';
export type Thresholds = Partial<Record<ThresholdMetric, Partial<Record<ThresholdKey, number>>>>;

export type Session = {
  userId: string;
  email: string;
  name: string | null;
};

export type ChatCursor = { id: number };
