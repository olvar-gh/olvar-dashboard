import { QueryClient } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createFixtureSource, DataProvider, keys, type AgentMessage, type FixtureScenario, type FixtureSource } from '@/data';
import { settle } from '@/data/testing/render-with-data';
import { subscribeScrollRequests } from '@/features/conversation/messageScroll';

import { ACTION } from '../actions';
import { resetBanners } from '../banner';
import { BANNER_TEST_ID } from '../BannerLayer';
import { NotificationsHost } from '../NotificationsHost';
import { forgetRegistration, permissionStore, rememberRegistration } from '../system';
import { scheduleTestNotification, testNotificationPayload } from '../testNotification';
import { resetHandledResponses } from '../useNativeNotifications';
import { useSignOutWithPush } from '../usePushRegistration';
import { UNREAD_BANNER_GRACE_MS } from '../unread';

type MockModule = typeof import('../../../../__mocks__/expo-notifications');

const mock = (Notifications as unknown as MockModule).__mock;
const { IosAuthorizationStatus } = jest.requireActual<MockModule>('../../../../__mocks__/expo-notifications');

const mockRouter = { canGoBack: jest.fn(() => true), dismissTo: jest.fn(), replace: jest.fn(), navigate: jest.fn() };
const mockPath = { current: '/' };

jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => mockRouter,
  useGlobalSearchParams: () => ({}),
  usePathname: () => mockPath.current,
}));

const metrics = { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 62, left: 0, right: 0, bottom: 34 } };

let source: FixtureSource;
let queryClient: QueryClient;
const scrolls: number[] = [];
let stopScrolls: () => void = () => undefined;

function setup(scenario: FixtureScenario) {
  source = createFixtureSource({ scenario, days: 2 });
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
}

function Providers({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <DataProvider source={source} queryClient={queryClient}>
        {children}
      </DataProvider>
    </SafeAreaProvider>
  );
}

async function renderHost() {
  return render(<NotificationsHost />, { wrapper: Providers });
}

async function plantLoaded() {
  await waitFor(() => expect(queryClient.getQueryData(keys.plant)).toBeTruthy());
  await advance(50);
}

async function messages(): Promise<AgentMessage[]> {
  const plant = await source.getPlant();
  return (await source.getChatPage(plant!.id, 100)) as AgentMessage[];
}

async function carePrompt() {
  const prompt = (await messages()).find((message) => message.kind === 'care_prompt');
  if (!prompt) throw new Error('no care prompt');
  return prompt;
}

function notificationFor(data: Record<string, unknown>, identifier = 'n-1') {
  return {
    date: Date.now(),
    request: {
      identifier,
      content: { title: String(data.title), body: String(data.body), data, categoryIdentifier: String(data.category) },
      trigger: { type: 'timeInterval' },
    },
  } as unknown as Notifications.Notification;
}

async function advance(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(async () => {
  jest.useFakeTimers();
  mock.reset();
  await forgetRegistration();
  resetBanners();
  resetHandledResponses();
  permissionStore.set('undetermined');
  mockPath.current = '/';
  Object.values(mockRouter).forEach((fn) => fn.mockClear());
  scrolls.length = 0;
  stopScrolls = subscribeScrollRequests((id) => scrolls.push(id));
});

afterEach(() => {
  stopScrolls();
  jest.useRealTimers();
});

describe('device registration', () => {
  it('registers the APNs token once notifications are allowed, and again when iOS refreshes it', async () => {
    setup('default');
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    const register = jest.spyOn(source, 'registerPush');
    await renderHost();
    await waitFor(() => expect(register).toHaveBeenCalledWith({ platform: 'ios', token: mock.state.token.toLowerCase() }));
    await act(async () => mock.refreshToken('FFEE'));
    await waitFor(() => expect(register).toHaveBeenLastCalledWith({ platform: 'ios', token: 'ffee' }));
  });

  it('does not ask for permission or register while notifications are not allowed', async () => {
    setup('default');
    const register = jest.spyOn(source, 'registerPush');
    await renderHost();
    await advance(50);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(register).not.toHaveBeenCalled();
  });

  it('removes the device from push before signing out', async () => {
    setup('default');
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    const order: string[] = [];
    jest.spyOn(source, 'unregisterPush').mockImplementation(async (token) => {
      order.push(`unregister:${token}`);
      return true;
    });
    const signOut = source.auth.signOut.bind(source.auth);
    jest.spyOn(source.auth, 'signOut').mockImplementation(async () => {
      order.push('signOut');
      return signOut();
    });
    await renderHost();
    await waitFor(() => expect(order).toEqual([]));
    await advance(50);
    const hook = await renderHook(() => useSignOutWithPush(), { wrapper: Providers });
    await act(async () => {
      await hook.result.current.mutateAsync();
    });
    expect(order).toEqual([`unregister:${mock.state.token.toLowerCase()}`, 'signOut']);
  });
  it('removes the token registered by an earlier app start even when the token lookup now fails', async () => {
    setup('default');
    rememberRegistration({ platform: 'ios', token: 'aabbcc' });
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    mock.state.tokenError = new Error('no token');
    const unregister = jest.spyOn(source, 'unregisterPush').mockResolvedValue(true);
    const hook = await renderHook(() => useSignOutWithPush(), { wrapper: Providers });
    await act(async () => {
      await hook.result.current.mutateAsync();
    });
    expect(unregister).toHaveBeenCalledWith('aabbcc');
  });

  it('waits for a registration still in flight before removing the device and signing out', async () => {
    setup('default');
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    const order: string[] = [];
    let finishRegister: () => void = () => undefined;
    jest.spyOn(source, 'registerPush').mockImplementation(
      (registration) =>
        new Promise((resolve) => {
          finishRegister = () => {
            order.push(`register:${registration.token}`);
            resolve(true as never);
          };
        }),
    );
    jest.spyOn(source, 'unregisterPush').mockImplementation(async (token) => {
      order.push(`unregister:${token}`);
      return true;
    });
    const signOut = source.auth.signOut.bind(source.auth);
    jest.spyOn(source.auth, 'signOut').mockImplementation(async () => {
      order.push('signOut');
      return signOut();
    });
    await renderHost();
    await advance(50);
    const hook = await renderHook(() => useSignOutWithPush(), { wrapper: Providers });
    let done: Promise<unknown> = Promise.resolve();
    await act(async () => {
      done = hook.result.current.mutateAsync();
      await jest.advanceTimersByTimeAsync(100);
    });
    expect(order).toEqual([]);
    await act(async () => {
      finishRegister();
      await done;
    });
    const token = mock.state.token.toLowerCase();
    expect(order).toEqual([`register:${token}`, `unregister:${token}`, 'signOut']);
  });
});

describe('categories', () => {
  it('registers the three categories with neutral titles, not the labels of the latest care card', async () => {
    setup('thirsty');
    await renderHost();
    await waitFor(() =>
      expect(mock.state.categories.get('CARE_PROMPT')?.map((action) => action.buttonTitle)).toEqual([
        'Log it', 'Open chat',
      ]),
    );
    expect(mock.state.categories.get('CARE_PROMPT_REMIND')?.map((action) => [action.identifier, action.buttonTitle])).toEqual([
      ['LOG_CARE', 'Log it'], ['REMIND', 'Remind me later'], ['OPEN', 'Open chat'],
    ]);
    expect(mock.state.categories.get('MESSAGE')?.map((action) => action.identifier)).toEqual([ACTION.open]);
    expect(mock.state.categories.get('CARE_PROMPT')?.every((action) => action.options?.opensAppToForeground)).toBe(true);
  });
});

describe('notification responses', () => {
  it('logs care from the Log it action, opens the chat and scrolls to the message', async () => {
    setup('thirsty');
    mockPath.current = '/settings';
    const prompt = await carePrompt();
    const log = jest.spyOn(source, 'logCare');
    await renderHost();
    const payload = { title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id, category: 'CARE_PROMPT', care_kind: 'watered' };
    await act(async () => mock.respond({ notification: notificationFor(payload), actionIdentifier: ACTION.logCare }));
    await waitFor(() => expect(log).toHaveBeenCalled());
    expect(log.mock.calls[0][1]).toMatchObject({ kinds: ['watered'], source: 'notification', source_message_id: prompt.id });
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/');
    expect(scrolls).toEqual([prompt.id]);
    await waitFor(async () => expect((await messages()).some((m) => m.kind === 'care_logged')).toBe(true));
  });

  it('creates the reminder from a REMIND response, opens the chat and scrolls to the message', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    const create = jest.spyOn(source, 'createReminder');
    await renderHost();
    const remindAt = '2099-12-08T17:00:00+00:00';
    const payload = {
      title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id,
      category: 'CARE_PROMPT_REMIND', care_kind: 'watered', remind_at: remindAt,
    };
    await act(async () => mock.respond({ notification: notificationFor(payload), actionIdentifier: ACTION.remind }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][1]).toMatchObject({ remind_at: remindAt, source_message_id: prompt.id, kind: 'watered' });
    expect(scrolls).toEqual([prompt.id]);
  });

  it('only opens the chat for a REMIND response whose remind_at has passed', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    const create = jest.spyOn(source, 'createReminder');
    await renderHost();
    const payload = {
      title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id,
      category: 'CARE_PROMPT_REMIND', care_kind: 'watered', remind_at: '2000-01-01T00:00:00+00:00',
    };
    await act(async () => mock.respond({ notification: notificationFor(payload), actionIdentifier: ACTION.remind }));
    await waitFor(() => expect(scrolls).toEqual([prompt.id]));
    expect(create).not.toHaveBeenCalled();
  });

  it('shows a banner when the reminder from a notification fails', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    jest.spyOn(source, 'createReminder').mockRejectedValue(new Error('offline'));
    await renderHost();
    const payload = {
      title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id,
      category: 'CARE_PROMPT_REMIND', care_kind: 'watered', remind_at: '2099-12-08T17:00:00+00:00',
    };
    await act(async () => mock.respond({ notification: notificationFor(payload), actionIdentifier: ACTION.remind }));
    expect(await screen.findByText('That reminder did not save. Try again from the chat.')).toBeTruthy();
  });

  it('handles the response that launched the app once', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    const log = jest.spyOn(source, 'logCare');
    const payload = { title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id, category: 'CARE_PROMPT', care_kind: 'watered' };
    const response = { notification: notificationFor(payload, 'cold'), actionIdentifier: ACTION.logCare };
    mock.setLastResponse(response);
    await renderHost();
    await waitFor(() => expect(log).toHaveBeenCalledTimes(1));
    await act(async () => mock.respond(response));
    await advance(50);
    expect(log).toHaveBeenCalledTimes(1);
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('shows a banner when logging from a notification fails', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    jest.spyOn(source, 'logCare').mockRejectedValue(new Error('offline'));
    await renderHost();
    const payload = { title: 'Sparks', body: prompt.content, plant_id: prompt.plant_id, message_id: prompt.id, category: 'CARE_PROMPT', care_kind: 'watered' };
    await act(async () => mock.respond({ notification: notificationFor(payload), actionIdentifier: ACTION.logCare }));
    expect(await screen.findByText('That did not log. Try again from the chat.')).toBeTruthy();
  });
});

describe('foreground presentation', () => {
  it('suppresses the system banner while the app is open', async () => {
    setup('default');
    await renderHost();
    const handler = mock.state.handler;
    expect(handler).not.toBeNull();
    await expect(handler!.handleNotification(notificationFor({ title: 'Sparks', body: 'Hi' }))).resolves.toMatchObject({
      shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false,
    });
  });

  it('shows the in-app banner for a notification that arrives in the foreground and opens the chat on tap', async () => {
    setup('default');
    mockPath.current = '/profile';
    await renderHost();
    await plantLoaded();
    const plant = await source.getPlant();
    await act(async () =>
      mock.receive(notificationFor({ title: 'Sparks', body: 'Good night!', plant_id: plant!.id, message_id: 3, category: 'MESSAGE' })),
    );
    expect(await screen.findByText('Good night!')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Sparks: Good night!'));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/');
    expect(scrolls).toEqual([3]);
  });

  it('ignores a foreground notification for a plant this session does not own', async () => {
    setup('default');
    mockPath.current = '/profile';
    await renderHost();
    await plantLoaded();
    await act(async () =>
      mock.receive(notificationFor({ title: 'Fern', body: 'Not yours', plant_id: '00000000-0000-4000-8000-0000000000ff', message_id: 9, category: 'MESSAGE' })),
    );
    await advance(50);
    expect(screen.queryByText('Not yours')).toBeNull();
  });

  it('clears the banner when the session ends so the next account never sees it', async () => {
    setup('default');
    mockPath.current = '/profile';
    const host = await renderHost();
    await plantLoaded();
    const plant = await source.getPlant();
    await act(async () =>
      mock.receive(notificationFor({ title: 'Sparks', body: 'Private note', plant_id: plant!.id, message_id: 4, category: 'MESSAGE' })),
    );
    expect(await screen.findByText('Private note')).toBeTruthy();
    await act(async () => host.unmount());
    await renderHost();
    await advance(50);
    expect(screen.queryByText('Private note')).toBeNull();
  });
});

describe('unread', () => {
  it('drops in a banner with the newest unread message and sets the app badge', async () => {
    setup('unread');
    await renderHost();
    await waitFor(() => expect(mock.state.badge).toBe(2));
    expect(screen.queryByTestId(BANNER_TEST_ID)).toBeNull();
    await advance(UNREAD_BANNER_GRACE_MS + 50);
    expect(await screen.findByText('I dry faster on bright days.')).toBeTruthy();
    const all = await messages();
    const firstUnread = all.find((message) => message.content === 'My soil is nicely moist again.');
    await fireEvent.press(screen.getByLabelText('Sparks: I dry faster on bright days.'));
    expect(scrolls).toEqual([firstUnread!.id]);
  });

  it('does not announce messages read before the grace period ends', async () => {
    setup('unread');
    await renderHost();
    await settle(() => mock.state.badge === 2);
    const plant = await source.getPlant();
    const lastId = Math.max(...(await messages()).map((message) => message.id));
    await act(async () => {
      await source.markChatRead(plant!.id, lastId);
      await queryClient.invalidateQueries();
    });
    await advance(UNREAD_BANNER_GRACE_MS + 50);
    expect(screen.queryByTestId(BANNER_TEST_ID)).toBeNull();
    await waitFor(() => expect(mock.state.badge).toBe(0));
  });
});

describe('test notification', () => {
  it('schedules a local notification with the contract payload of the latest care card', async () => {
    setup('thirsty');
    const prompt = await carePrompt();
    const payload = testNotificationPayload(await messages(), 'Sparks');
    expect(payload).toMatchObject({ category: 'CARE_PROMPT_REMIND', message_id: prompt.id, care_kind: 'watered', title: 'Sparks' });
    mock.setPermission(IosAuthorizationStatus.AUTHORIZED);
    permissionStore.set('granted');
    await scheduleTestNotification(payload!);
    expect(mock.state.scheduled[0]).toMatchObject({
      content: { title: 'Sparks', categoryIdentifier: 'CARE_PROMPT_REMIND', data: payload },
      trigger: { type: 'timeInterval', seconds: 5 },
    });
  });

  it('asks for permission first and schedules nothing when refused', async () => {
    mock.setPermission(IosAuthorizationStatus.NOT_DETERMINED, IosAuthorizationStatus.DENIED);
    const payload = { title: 'Sparks', body: 'Hi', plant_id: 'p', message_id: 1, category: 'MESSAGE', trigger: null, care_kind: null, remind_at: null } as const;
    await expect(scheduleTestNotification(payload)).resolves.toBeNull();
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalled();
    expect(mock.state.scheduled).toHaveLength(0);
  });
});
