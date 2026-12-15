import { readFileSync } from 'fs';
import { join } from 'path';
import { runInNewContext } from 'vm';

import { SW_MESSAGE } from '../config';

const source = readFileSync(join(__dirname, '../../../../public/sw.js'), 'utf8');
const ORIGIN = 'https://olvar.example';

type Client = { url: string; visibilityState: string; focused: boolean; focus: jest.Mock; postMessage: jest.Mock; navigate: jest.Mock };
type Handler = (event: Record<string, unknown>) => void;

function client(overrides: Partial<Client> = {}): Client {
  return {
    url: `${ORIGIN}/`, visibilityState: 'hidden', focused: false, focus: jest.fn(async () => undefined), postMessage: jest.fn(),
    navigate: jest.fn(async () => null), ...overrides,
  };
}

type Timers = { setTimeout: (fn: () => void, ms: number) => unknown; clearTimeout: (id: unknown) => void };

const immediateTimeout: Timers = { setTimeout: (fn) => setImmediate(fn), clearTimeout: (id) => clearImmediate(id as NodeJS.Immediate) };

function worker(windows: Client[], timers: Timers = { setTimeout, clearTimeout } as Timers) {
  const handlers = new Map<string, Handler>();
  const self = {
    location: { origin: ORIGIN },
    registration: { showNotification: jest.fn(async () => undefined) },
    clients: {
      matchAll: jest.fn(async () => windows),
      openWindow: jest.fn(async () => null),
      claim: jest.fn(async () => undefined),
    },
    skipWaiting: jest.fn(),
    addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
  };
  runInNewContext(source, { self, URL, Number, JSON, MessageChannel, ...timers });
  const dispatch = async (type: string, event: Record<string, unknown>) => {
    let pending: Promise<unknown> = Promise.resolve();
    handlers.get(type)!({ ...event, waitUntil: (promise: Promise<unknown>) => (pending = promise) });
    await pending;
  };
  return { self, dispatch };
}

const payload = {
  title: 'Sparks', body: "I'm a little thirsty.", plant_id: 'plant-1', message_id: 130, category: 'CARE_PROMPT',
};

function pushEvent(data: unknown) {
  return { data: { json: () => (typeof data === 'string' ? JSON.parse(data) : data) } };
}

describe('service worker', () => {
  it.each(['CARE_PROMPT_REMIND', 'CARE_PROMPT', 'MESSAGE'])('shows a %s push with its payload intact', async (category) => {
    const { self, dispatch } = worker([client()]);
    const push = { ...payload, category, care_kind: 'watered', remind_at: '2026-12-08T17:00:00+00:00' };
    await dispatch('push', pushEvent(push));
    expect(self.registration.showNotification).toHaveBeenCalledWith('Sparks', expect.objectContaining({ data: push }));
  });

  it('shows a push with the contract payload, grouped by plant', async () => {
    const { self, dispatch } = worker([client()]);
    await dispatch('push', pushEvent(payload));
    expect(self.registration.showNotification).toHaveBeenCalledWith('Sparks', expect.objectContaining({
      body: "I'm a little thirsty.", tag: 'plant-1', data: payload,
    }));
  });

  it('hands the push to the open tab instead when the person is looking at it', async () => {
    const tab = client({ visibilityState: 'visible', focused: true });
    const { self, dispatch } = worker([tab]);
    await dispatch('push', pushEvent(payload));
    expect(self.registration.showNotification).not.toHaveBeenCalled();
    expect(tab.postMessage).toHaveBeenCalledWith({ type: SW_MESSAGE.push, payload });
  });

  it('ignores pushes that are not from the agent', async () => {
    const { self, dispatch } = worker([]);
    await dispatch('push', pushEvent('"hello"'));
    await dispatch('push', { data: { json: () => { throw new Error('bad'); } } });
    await dispatch('push', { data: null });
    expect(self.registration.showNotification).not.toHaveBeenCalled();
  });

  it('focuses an open tab on click and lets it open the message once it acknowledges', async () => {
    const tab = client({
      postMessage: jest.fn((_message: unknown, ports: MessagePort[]) => ports[0].postMessage({ type: SW_MESSAGE.openAck })),
    });
    const { self, dispatch } = worker([tab]);
    const close = jest.fn();
    await dispatch('notificationclick', { notification: { close, data: payload } });
    expect(close).toHaveBeenCalled();
    expect(tab.focus).toHaveBeenCalled();
    expect(tab.postMessage).toHaveBeenCalledWith({ type: SW_MESSAGE.open, message_id: 130 }, [expect.anything()]);
    expect(tab.navigate).not.toHaveBeenCalled();
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it('navigates a tab that does not acknowledge, for example one signed out, to the message link', async () => {
    const tab = client({ url: `${ORIGIN}/sign-in` });
    const { self, dispatch } = worker([tab], immediateTimeout);
    await dispatch('notificationclick', { notification: { close: jest.fn(), data: payload } });
    expect(tab.focus).toHaveBeenCalled();
    expect(tab.postMessage).toHaveBeenCalledWith({ type: SW_MESSAGE.open, message_id: 130 }, [expect.anything()]);
    expect(tab.navigate).toHaveBeenCalledWith(`${ORIGIN}/?message=130`);
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it('opens a new window at the message when the silent tab cannot be navigated by this worker', async () => {
    const tab = client({ navigate: jest.fn(async () => { throw new TypeError('not controlled'); }) });
    const { self, dispatch } = worker([tab], immediateTimeout);
    await dispatch('notificationclick', { notification: { close: jest.fn(), data: payload } });
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/?message=130`);
  });

  it('only focuses an open tab for a click without a message', async () => {
    const tab = client();
    const { self, dispatch } = worker([tab]);
    await dispatch('notificationclick', { notification: { close: jest.fn(), data: null } });
    expect(tab.focus).toHaveBeenCalled();
    expect(tab.postMessage).not.toHaveBeenCalled();
    expect(tab.navigate).not.toHaveBeenCalled();
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it('opens the app at the message when no tab is open', async () => {
    const { self, dispatch } = worker([client({ url: 'https://elsewhere.example/' })]);
    await dispatch('notificationclick', { notification: { close: jest.fn(), data: payload } });
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/?message=130`);
  });

  it('opens the app home for a click without a message', async () => {
    const { self, dispatch } = worker([]);
    await dispatch('notificationclick', { notification: { close: jest.fn(), data: null } });
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/`);
  });
});
