import type * as Real from 'expo-notifications';

type Listener<T> = (event: T) => void;
type PermissionsStatus = Awaited<ReturnType<typeof Real.getPermissionsAsync>>;

function channel<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    add(listener: Listener<T>) {
      listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
    emit(event: T) {
      listeners.forEach((listener) => listener(event));
    },
    size: () => listeners.size,
    clear: () => listeners.clear(),
  };
}

const received = channel<Real.Notification>();
const responses = channel<Real.NotificationResponse>();
const tokens = channel<Real.DevicePushToken>();

export const DEFAULT_ACTION_IDENTIFIER = 'expo.modules.notifications.actions.DEFAULT';

export enum SchedulableTriggerInputTypes {
  CALENDAR = 'calendar',
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
  DATE = 'date',
  TIME_INTERVAL = 'timeInterval',
}

export enum IosAuthorizationStatus {
  NOT_DETERMINED = 0,
  DENIED = 1,
  AUTHORIZED = 2,
  PROVISIONAL = 3,
  EPHEMERAL = 4,
}

function permissions(status: IosAuthorizationStatus): PermissionsStatus {
  const granted = status >= IosAuthorizationStatus.AUTHORIZED;
  return {
    status: granted ? 'granted' : status === IosAuthorizationStatus.DENIED ? 'denied' : 'undetermined',
    granted,
    canAskAgain: status === IosAuthorizationStatus.NOT_DETERMINED,
    expires: 'never',
    ios: { status },
  } as PermissionsStatus;
}

const state = {
  current: IosAuthorizationStatus.NOT_DETERMINED,
  onRequest: IosAuthorizationStatus.AUTHORIZED,
  token: 'A1B2C3D4E5F60718293A4B5C6D7E8F90A1B2C3D4E5F60718293A4B5C6D7E8F90',
  tokenError: null as Error | null,
  badge: 0,
  categories: new Map<string, Real.NotificationAction[]>(),
  scheduled: [] as Real.NotificationRequestInput[],
  lastResponse: null as Real.NotificationResponse | null,
  handler: null as Real.NotificationHandler | null,
};

export const getPermissionsAsync = jest.fn(async () => permissions(state.current));
export const requestPermissionsAsync = jest.fn(async () => {
  if (state.current === IosAuthorizationStatus.NOT_DETERMINED) state.current = state.onRequest;
  return permissions(state.current);
});
export const getDevicePushTokenAsync = jest.fn(async () => {
  if (state.tokenError) throw state.tokenError;
  return { type: 'ios', data: state.token } as Real.DevicePushToken;
});
export const setBadgeCountAsync = jest.fn(async (count: number) => {
  state.badge = count;
  return true;
});
export const getBadgeCountAsync = jest.fn(async () => state.badge);
export const setNotificationCategoryAsync = jest.fn(async (identifier: string, actions: Real.NotificationAction[]) => {
  state.categories.set(identifier, actions);
  return { identifier, actions };
});
export const scheduleNotificationAsync = jest.fn(async (request: Real.NotificationRequestInput) => {
  state.scheduled.push(request);
  return `scheduled-${state.scheduled.length}`;
});
export const setNotificationHandler = jest.fn((handler: Real.NotificationHandler | null) => {
  state.handler = handler;
});
export const getLastNotificationResponse = jest.fn(() => state.lastResponse);
export const getLastNotificationResponseAsync = jest.fn(async () => state.lastResponse);
export const clearLastNotificationResponse = jest.fn(() => {
  state.lastResponse = null;
});
export const clearLastNotificationResponseAsync = jest.fn(async () => {
  state.lastResponse = null;
});
export const addNotificationReceivedListener = jest.fn((listener: Listener<Real.Notification>) => received.add(listener));
export const addNotificationResponseReceivedListener = jest.fn((listener: Listener<Real.NotificationResponse>) =>
  responses.add(listener),
);
export const addPushTokenListener = jest.fn((listener: Listener<Real.DevicePushToken>) => tokens.add(listener));

export const __mock = {
  state,
  setPermission(status: IosAuthorizationStatus, onRequest: IosAuthorizationStatus = IosAuthorizationStatus.AUTHORIZED) {
    state.current = status;
    state.onRequest = onRequest;
  },
  setLastResponse(response: Real.NotificationResponse | null) {
    state.lastResponse = response;
  },
  receive(notification: Real.Notification) {
    received.emit(notification);
  },
  respond(response: Real.NotificationResponse) {
    state.lastResponse = response;
    responses.emit(response);
  },
  refreshToken(data: string) {
    tokens.emit({ type: 'ios', data });
  },
  listenerCounts() {
    return { received: received.size(), responses: responses.size(), tokens: tokens.size() };
  },
  reset() {
    state.current = IosAuthorizationStatus.NOT_DETERMINED;
    state.onRequest = IosAuthorizationStatus.AUTHORIZED;
    state.tokenError = null;
    state.badge = 0;
    state.categories.clear();
    state.scheduled.length = 0;
    state.lastResponse = null;
    state.handler = null;
    received.clear();
    responses.clear();
    tokens.clear();
  },
};
