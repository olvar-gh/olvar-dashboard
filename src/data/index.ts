export { DataProvider, createQueryClient } from './provider';
export { useDataSource, useNow } from './context';
export { keys } from './keys';
export { fetchAll, FetchAllError, PAGE_SIZE } from './fetch-all';
export { ChatError, DataError, type DataSource, type LiveHandlers } from './source';
export { createFixtureSource, type FixtureSource } from './source/fixtures';
export * from './types';

export { useSession, useSignIn, useSignOut, useUpdateName, useChangePassword } from './queries/account';
export { usePlant, useUpdatePlant } from './queries/plant';
export { useThresholds, mergeThresholds, targetBand } from './queries/thresholds';
export { usePlantStatus } from './queries/status';
export { useDevice } from './queries/device';
export { useGateway } from './queries/gateway';
export { useLatest, useLatestReadings } from './queries/latest';
export { useDayReadings, useReadings24h } from './queries/readings-24h';
export { useHourly, useHourlyBetween, useDaily } from './queries/hourly';
export { useOfflinePeriods, useDayExtrema, useFirstUserMessage, useDayEvents } from './queries/offline-periods';
export { useChatHistory, useSendChat, CHAT_PAGE_SIZE } from './queries/chat';
export { useCalibrationReadings, useSaveCalibration } from './queries/calibration';

export { createDataSource } from './source/create';
export { parseChatMessage } from './agent-schema';
export { getFixtureScenario, type FixtureScenario } from './fixtures/scenario';
export {
  useMood, useAgentSettings, useUpdateAgentSettings, useInsights, useMarkInsightRead,
  useChatUnread, useUnreadCount, useMarkChatRead, useRegisterPush, useUnregisterPush,
} from './queries/agent';
export { useCareOverview, useCareEvents, useReminders, useLogCare, useCreateReminder, CARE_PAGE_SIZE } from './queries/care';
