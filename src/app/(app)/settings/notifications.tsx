import { Stack } from 'expo-router';

import { NotificationsScreen } from '@/features/settings';

export default function NotificationsRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Notifications' }} />
      <NotificationsScreen />
    </>
  );
}
