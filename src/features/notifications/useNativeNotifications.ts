import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef, useState } from 'react';
import { DevSettings } from 'react-native';

import { haptic } from '@/components/motion';
import { keys, useChatHistory, useCreateReminder, useLogCare, usePlant } from '@/data';

import { categoryDefinitions, failureText, responseIntent, responseKey } from './actions';
import { announceBanner, ownsPayload } from './banner';
import { payloadFromNotification } from './payload';
import { performIntent } from './respond';
import { registrationFromToken } from './system';
import { scheduleTestNotification, TEST_NOTIFICATION_LABEL, testNotificationPayload } from './testNotification';
import { useOpenConversation } from './useOpenConversation';
import { useRegisterDevice } from './usePushRegistration';

export const FOREGROUND_BEHAVIOR: Notifications.NotificationBehavior = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};

export function installForegroundHandler(): void {
  Notifications.setNotificationHandler({ handleNotification: async () => FOREGROUND_BEHAVIOR });
}

export function registerCategories(): Promise<unknown> {
  return Promise.all(
    categoryDefinitions().map((category) =>
      Notifications.setNotificationCategoryAsync(
        category.identifier,
        category.actions.map((action) => ({ ...action, options: { opensAppToForeground: true } })),
      ),
    ),
  );
}

export function useNotificationCategories(): void {
  useEffect(() => {
    void registerCategories().catch(() => undefined);
  }, []);
}

export function useForegroundNotifications(fallbackTitle: string): void {
  const qc = useQueryClient();
  const plantId = usePlant().data?.id;
  const latest = useRef({ fallbackTitle, plantId });
  useEffect(() => {
    latest.current = { fallbackTitle, plantId };
  });
  useEffect(() => {
    installForegroundHandler();
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      const payload = payloadFromNotification(notification);
      const { content } = notification.request;
      if (!payload) {
        announceBanner({ messageId: null, title: content.title ?? latest.current.fallbackTitle, body: content.body ?? '', scrollTo: null });
        return;
      }
      if (!ownsPayload(payload, latest.current.plantId)) return;
      announceBanner({ messageId: payload.message_id, title: payload.title, body: payload.body, scrollTo: payload.message_id });
      void qc.invalidateQueries({ queryKey: keys.chat(payload.plant_id) });
      void qc.invalidateQueries({ queryKey: keys.chatUnread(payload.plant_id) });
    });
    return () => {
      subscription.remove();
      Notifications.setNotificationHandler(null);
    };
  }, [qc]);
}

const handledResponses = new Set<string>();

export function resetHandledResponses(): void {
  handledResponses.clear();
}

export function useNotificationResponses(): void {
  const plantId = usePlant().data?.id;
  const logCare = useLogCare();
  const createReminder = useCreateReminder();
  const openConversation = useOpenConversation();
  const actions = useRef({ logCare: logCare.mutateAsync, createReminder: createReminder.mutateAsync, openConversation });
  useEffect(() => {
    actions.current = { logCare: logCare.mutateAsync, createReminder: createReminder.mutateAsync, openConversation };
  });
  const pending = useRef<Notifications.NotificationResponse[]>([]);
  const [received, setReceived] = useState(0);

  useEffect(() => {
    const take = (response: Notifications.NotificationResponse) => {
      const key = responseKey(response.notification.request.identifier, response.actionIdentifier);
      if (handledResponses.has(key)) return false;
      handledResponses.add(key);
      pending.current.push(response);
      return true;
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) take(last);
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      if (take(response)) setReceived((n) => n + 1);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!plantId || pending.current.length === 0) return;
    const batch = pending.current.splice(0);
    Notifications.clearLastNotificationResponse();
    for (const response of batch) {
      const payload = payloadFromNotification(response.notification);
      if (!payload || !ownsPayload(payload, plantId)) {
        actions.current.openConversation(null);
        continue;
      }
      const intent = responseIntent(response.actionIdentifier, payload);
      void performIntent(intent, actions.current).then((outcome) => {
        if (outcome === 'done') haptic('success');
        if (outcome !== 'failed') return;
        haptic('error');
        announceBanner({ messageId: null, title: payload.title, body: failureText(intent), scrollTo: intent.messageId });
      });
    }
  }, [plantId, received]);
}

export function usePushTokenRefresh(): void {
  const registerDevice = useRegisterDevice();
  useEffect(() => {
    const subscription = Notifications.addPushTokenListener((token) => {
      void registerDevice(registrationFromToken(token.data));
    });
    return () => subscription.remove();
  }, [registerDevice]);
}

let devMenuAction: (() => void) | null = null;
let devMenuInstalled = false;

export function useTestNotificationMenu(title: string): void {
  const { messages } = useChatHistory();
  const latest = useRef({ messages, title });
  useEffect(() => {
    latest.current = { messages, title };
  });
  useEffect(() => {
    if (!__DEV__) return;
    devMenuAction = () => {
      const payload = testNotificationPayload(latest.current.messages, latest.current.title);
      if (payload) void scheduleTestNotification(payload).catch(() => undefined);
    };
    if (!devMenuInstalled) {
      devMenuInstalled = true;
      DevSettings.addMenuItem(TEST_NOTIFICATION_LABEL, () => devMenuAction?.());
    }
    return () => {
      devMenuAction = null;
    };
  }, []);
}
