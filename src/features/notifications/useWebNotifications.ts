import { useEffect, useRef } from 'react';

import { usePlant } from '@/data';

import { announceBanner, ownsPayload } from './banner';
import { SW_MESSAGE } from './config';
import { parsePushPayload } from './payload';
import { serviceWorkerRegistration } from './system.web';
import { documentTitle } from './unread';

export const APP_TITLE = 'Olvar';

type WorkerMessage = { type?: unknown; message_id?: unknown; payload?: unknown };

export function workerMessageAction(data: unknown):
  | { type: 'open'; messageId: number }
  | { type: 'banner'; payload: NonNullable<ReturnType<typeof parsePushPayload>> }
  | null {
  if (!data || typeof data !== 'object') return null;
  const message = data as WorkerMessage;
  if (message.type === SW_MESSAGE.open) {
    const id = Number(message.message_id);
    return Number.isSafeInteger(id) && id > 0 ? { type: 'open', messageId: id } : null;
  }
  if (message.type === SW_MESSAGE.push) {
    const payload = parsePushPayload(message.payload);
    return payload ? { type: 'banner', payload } : null;
  }
  return null;
}

type WorkerEvent = { data: unknown; ports: readonly Pick<MessagePort, 'postMessage'>[] };

export function respondToWorker(event: WorkerEvent, openConversation: (messageId: number) => void, ownerPlantId: string | undefined): void {
  const action = workerMessageAction(event.data);
  if (action?.type === 'open') {
    openConversation(action.messageId);
    event.ports[0]?.postMessage({ type: SW_MESSAGE.openAck });
  }
  if (action?.type === 'banner' && ownsPayload(action.payload, ownerPlantId)) {
    const { payload } = action;
    announceBanner({ messageId: payload.message_id, title: payload.title, body: payload.body, scrollTo: payload.message_id });
  }
}

export function useServiceWorker(openConversation: (messageId: number | null) => void): void {
  const plantId = usePlant().data?.id;
  const open = useRef(openConversation);
  const owner = useRef(plantId);
  useEffect(() => {
    open.current = openConversation;
    owner.current = plantId;
  });
  useEffect(() => {
    const container = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker;
    if (!container) return;
    void serviceWorkerRegistration();
    const onMessage = (event: MessageEvent) => respondToWorker(event, open.current, owner.current);
    container.addEventListener('message', onMessage);
    return () => container.removeEventListener('message', onMessage);
  }, []);
}

export function useDocumentTitle(unreadCount: number): void {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = documentTitle(APP_TITLE, unreadCount);
  }, [unreadCount]);
  useEffect(
    () => () => {
      if (typeof document !== 'undefined') document.title = APP_TITLE;
    },
    [],
  );
}
