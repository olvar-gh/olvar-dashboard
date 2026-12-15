import type {
  AgentMessage,
  AgentSettings,
  AgentSettingsPatch,
  CareCursor,
  CareEvent,
  CareLogInput,
  CareLogResult,
  CareOverview,
  ChatCursor,
  ChatMessageRow,
  ChatUnread,
  DailyRow,
  Device,
  Gateway,
  HourlyRow,
  Insight,
  OfflinePeriodRow,
  PlantMood,
  PlantPatch,
  PlantStatus,
  PlantWithProfile,
  PushRegistration,
  PushSubscriptionRow,
  Reading,
  ReadingColumn,
  Reminder,
  ReminderInput,
  Session,
  Thresholds,
} from '../types';

export type LiveHandlers = {
  onReading: () => void;
  onDevice: (row: Device) => void;
  onCareEvent?: (row: CareEvent) => void;
  onInsight?: (row: Insight) => void;
  onChatMessage: (row: ChatMessageRow) => void;
  onReconnect: () => void;
  onReady?: (table: LiveTable) => void;
};

export type LiveTable = 'readings' | 'devices' | 'chat_messages' | 'care_events' | 'insights';

export type LiveTarget = { deviceId?: string; plantId: string };

export interface AuthApi {
  getSession(): Promise<Session | null>;
  onChange(listener: (session: Session | null) => void): () => void;
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  updateName(name: string): Promise<Session>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
}

export interface DataSource {
  readonly kind: 'supabase' | 'fixtures';
  readonly auth: AuthApi;
  readonly fixedNow?: Date;

  getMood(plantId: string): Promise<PlantMood>;
  getCareOverview(plantId: string): Promise<CareOverview>;
  listCareEvents(plantId: string, limit: number, before?: CareCursor): Promise<CareEvent[]>;
  getAgentSettings(plantId: string): Promise<AgentSettings>;
  updateAgentSettings(plantId: string, patch: AgentSettingsPatch): Promise<AgentSettings>;
  listInsights(plantId: string): Promise<Insight[]>;
  markInsightRead(insightId: number): Promise<Insight>;
  getChatUnread(plantId: string): Promise<ChatUnread>;
  markChatRead(plantId: string, messageId: number): Promise<number>;
  logCare(plantId: string, input: CareLogInput): Promise<CareLogResult>;
  createReminder(plantId: string, input: ReminderInput): Promise<Reminder>;
  listReminders(plantId: string): Promise<Reminder[]>;
  registerPush(registration: PushRegistration): Promise<PushSubscriptionRow>;
  unregisterPush(token: string): Promise<boolean>;

  getPlant(): Promise<PlantWithProfile | null>;
  updatePlant(plantId: string, patch: PlantPatch): Promise<PlantWithProfile>;
  getEffectiveThresholds(plantId: string): Promise<Thresholds | null>;

  getStatus(plantId: string): Promise<PlantStatus | null>;
  getDevice(plantId: string): Promise<Device | null>;
  updateCalibration(deviceId: string, dryRaw: number, wetRaw: number): Promise<Device>;
  getGateway(): Promise<Gateway | null>;

  getLatestReadings(deviceId: string, limit: number): Promise<Reading[]>;
  getReadings(deviceId: string, from: Date, to: Date): Promise<Reading[]>;
  getHourly(deviceId: string, from: Date, to: Date): Promise<HourlyRow[]>;
  getDaily(deviceId: string, fromDate: string, toDate: string): Promise<DailyRow[]>;
  getOfflinePeriods(deviceId: string, from: Date, to: Date): Promise<OfflinePeriodRow[]>;
  findReadingWithValue(deviceId: string, from: Date, to: Date, column: ReadingColumn, value: number): Promise<Reading | null>;
  findExtremeReading(deviceId: string, from: Date, to: Date, column: ReadingColumn, direction: 'asc' | 'desc'): Promise<Reading | null>;

  getChatPage(plantId: string, limit: number, before?: ChatCursor): Promise<AgentMessage[]>;
  getFirstUserMessage(plantId: string, from: Date, to: Date): Promise<AgentMessage | null>;
  sendChat(plantId: string, message: string): Promise<AgentMessage>;

  subscribe(target: LiveTarget, handlers: LiveHandlers): () => void;
}

export type ChatErrorKind = 'rate_limited' | 'invalid_message' | 'unauthorized' | 'not_found' | 'failed';

export class ChatError extends Error {
  constructor(
    readonly kind: ChatErrorKind,
    message: string,
    readonly retryAfterS?: number,
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

export class DataError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'DataError';
  }
}
