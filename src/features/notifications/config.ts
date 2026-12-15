export function vapidPublicKey(): string | null {
  const key = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  return key ? key : null;
}

export const SERVICE_WORKER_URL = '/sw.js';

export const MESSAGE_QUERY_KEY = 'message';

export const SW_MESSAGE = { open: 'olvar:open-message', openAck: 'olvar:open-message-ack', push: 'olvar:push' } as const;

export function applicationServerKey(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64url.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function messageIdFromParam(param: string | string[] | null | undefined): number | null {
  const value = Array.isArray(param) ? param[0] : param;
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
