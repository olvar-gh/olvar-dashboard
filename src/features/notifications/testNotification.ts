import * as Notifications from 'expo-notifications';

import type { ChatMessageRow } from '@/data';

import { isAgentMessage, payloadForMessage, type PushPayload } from './payload';
import { permissionStore, requestPermission } from './system';

export const TEST_NOTIFICATION_LABEL = 'Send test notification';
export const TEST_NOTIFICATION_DELAY_S = 5;

export function testNotificationPayload(messages: readonly ChatMessageRow[] | undefined, title: string): PushPayload | null {
  const plantMessages = (messages ?? []).filter(isAgentMessage).filter((message) => message.role === 'plant');
  const source = plantMessages.findLast((message) => message.kind === 'care_prompt') ?? plantMessages.at(-1);
  return source ? payloadForMessage(source, title) : null;
}

export async function scheduleTestNotification(payload: PushPayload): Promise<string | null> {
  const state = permissionStore.get() === 'undetermined' ? await requestPermission() : permissionStore.get();
  if (state !== 'granted') return null;
  return Notifications.scheduleNotificationAsync({
    content: {
      title: payload.title,
      body: payload.body,
      data: payload,
      categoryIdentifier: payload.category,
      threadIdentifier: payload.plant_id,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: TEST_NOTIFICATION_DELAY_S },
  });
}
