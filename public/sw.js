const OPEN_MESSAGE = 'olvar:open-message';
const PUSH_MESSAGE = 'olvar:push';
const OPEN_ACK = 'olvar:open-message-ack';
const OPEN_ACK_TIMEOUT_MS = 1500;
const NOTIFICATION_ICON = '/favicon.ico';

function readPayload(event) {
  if (!event.data) return null;
  try {
    const payload = event.data.json();
    return payload && typeof payload.title === 'string' ? payload : null;
  } catch {
    return null;
  }
}

function messageIdOf(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function sameOrigin(client) {
  return new URL(client.url).origin === self.location.origin;
}

async function appWindows() {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return windows.filter(sameOrigin);
}

async function deliver(payload) {
  const windows = await appWindows();
  const watching = windows.find((client) => client.visibilityState === 'visible' && client.focused);
  if (watching) {
    watching.postMessage({ type: PUSH_MESSAGE, payload });
    return;
  }
  await self.registration.showNotification(payload.title, {
    body: typeof payload.body === 'string' ? payload.body : '',
    tag: typeof payload.plant_id === 'string' ? payload.plant_id : undefined,
    renotify: typeof payload.plant_id === 'string',
    icon: NOTIFICATION_ICON,
    data: payload,
  });
}

function messageUrl(messageId) {
  return new URL(messageId ? `/?message=${messageId}` : '/', self.location.origin).href;
}

function askToOpen(client, messageId) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      resolve(false);
    }, OPEN_ACK_TIMEOUT_MS);
    channel.port1.onmessage = (event) => {
      if (!event.data || event.data.type !== OPEN_ACK) return;
      clearTimeout(timer);
      channel.port1.close();
      resolve(true);
    };
    client.postMessage({ type: OPEN_MESSAGE, message_id: messageId }, [channel.port2]);
  });
}

async function navigateClient(client, url) {
  try {
    await client.navigate(url);
  } catch {
    await self.clients.openWindow(url);
  }
}

async function openMessage(messageId) {
  const windows = await appWindows();
  const client = windows[0];
  if (!client) {
    await self.clients.openWindow(messageUrl(messageId));
    return;
  }
  await client.focus();
  if (!messageId) return;
  if (await askToOpen(client, messageId)) return;
  await navigateClient(client, messageUrl(messageId));
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  const payload = readPayload(event);
  if (payload) event.waitUntil(deliver(payload));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  event.waitUntil(openMessage(messageIdOf(data.message_id)));
});
