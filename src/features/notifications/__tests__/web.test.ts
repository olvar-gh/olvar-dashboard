import { applicationServerKey, messageIdFromParam, SW_MESSAGE } from '../config';
import { respondToWorker, workerMessageAction } from '../useWebNotifications';

type FakeNotification = { permission: 'default' | 'granted' | 'denied'; requestPermission: jest.Mock };

const globals = globalThis as unknown as { Notification?: FakeNotification; navigator: Record<string, unknown> };

function installBrowser(permission: FakeNotification['permission'], answer: FakeNotification['permission']) {
  globals.Notification = {
    permission,
    requestPermission: jest.fn(async () => {
      const api = globals.Notification!;
      if (api.permission === 'default') api.permission = answer;
      return api.permission;
    }),
  };
  Object.defineProperty(globals.navigator, 'serviceWorker', { value: {}, configurable: true });
}

function loadSystem() {
  let system!: typeof import('../system.web');
  jest.isolateModules(() => {
    system = jest.requireActual<typeof import('../system.web')>('../system.web');
  });
  return system;
}

afterEach(() => {
  delete globals.Notification;
  delete (globals.navigator as { serviceWorker?: unknown }).serviceWorker;
});

describe('web permission', () => {
  it('is unsupported without the Notifications API', async () => {
    const system = loadSystem();
    expect(system.permissionStore.get()).toBe('unsupported');
    await expect(system.requestPermission()).resolves.toBe('unsupported');
  });

  it('asks the browser and follows its answer', async () => {
    installBrowser('default', 'granted');
    const system = loadSystem();
    expect(system.permissionStore.get()).toBe('undetermined');
    await expect(system.requestPermission()).resolves.toBe('granted');
    expect(system.permissionStore.get()).toBe('granted');
  });

  it('stays blocked when the person blocked the site, and Try again reads the state again', async () => {
    installBrowser('denied', 'denied');
    const system = loadSystem();
    expect(system.permissionStore.get()).toBe('denied');
    await expect(system.requestPermission()).resolves.toBe('denied');
    globals.Notification!.permission = 'granted';
    await system.requestPermission();
    expect(system.permissionStore.get()).toBe('granted');
  });

  it('turns a push subscription into the contract registration', () => {
    const system = loadSystem();
    expect(
      system.registrationFromSubscription({ endpoint: 'https://push.example/abc', keys: { p256dh: 'BOr', auth: 'k2' } }),
    ).toEqual({ platform: 'web', token: 'https://push.example/abc', keys: { p256dh: 'BOr', auth: 'k2' } });
    expect(system.registrationFromSubscription({ endpoint: 'https://push.example/abc', keys: {} })).toBeNull();
    expect(system.registrationFromSubscription(null)).toBeNull();
  });

  it('says push is not configured without a VAPID key', () => {
    const previous = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;
    delete process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;
    expect(loadSystem().pushConfigured()).toBe(false);
    process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY = 'BElided';
    expect(loadSystem().pushConfigured()).toBe(true);
    if (previous === undefined) delete process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;
    else process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY = previous;
  });
});

describe('web helpers', () => {
  it('decodes the base64url VAPID key', () => {
    expect(Array.from(applicationServerKey('AQID-_8'))).toEqual([1, 2, 3, 251, 255]);
  });

  it('reads the message parameter of a notification click', () => {
    expect(messageIdFromParam('130')).toBe(130);
    expect(messageIdFromParam(['130', '7'])).toBe(130);
    expect(messageIdFromParam('abc')).toBeNull();
    expect(messageIdFromParam('0')).toBeNull();
    expect(messageIdFromParam('1e3')).toBeNull();
    expect(messageIdFromParam(undefined)).toBeNull();
    expect(messageIdFromParam(null)).toBeNull();
  });

  it('routes service worker messages to opening the chat or an in-tab banner', () => {
    expect(workerMessageAction({ type: SW_MESSAGE.open, message_id: 130 })).toEqual({ type: 'open', messageId: 130 });
    expect(workerMessageAction({ type: SW_MESSAGE.open, message_id: -1 })).toBeNull();
    const payload = { title: 'Sparks', body: 'Hi', plant_id: 'p', message_id: 5, category: 'MESSAGE' };
    expect(workerMessageAction({ type: SW_MESSAGE.push, payload })).toMatchObject({ type: 'banner', payload: { message_id: 5 } });
    expect(workerMessageAction({ type: SW_MESSAGE.push, payload: {} })).toBeNull();
    expect(workerMessageAction('hello')).toBeNull();
  });

  it('opens the chat for a worker request and acknowledges it on the reply port, so the worker does not navigate', () => {
    const open = jest.fn();
    const port = { postMessage: jest.fn() };
    respondToWorker({ data: { type: SW_MESSAGE.open, message_id: 130 }, ports: [port] }, open, 'p');
    expect(open).toHaveBeenCalledWith(130);
    expect(port.postMessage).toHaveBeenCalledWith({ type: SW_MESSAGE.openAck });
    respondToWorker({ data: { type: SW_MESSAGE.open, message_id: 0 }, ports: [port] }, open, 'p');
    expect(port.postMessage).toHaveBeenCalledTimes(1);
    expect(() => respondToWorker({ data: { type: SW_MESSAGE.open, message_id: 7 }, ports: [] }, open, 'p')).not.toThrow();
  });
});
