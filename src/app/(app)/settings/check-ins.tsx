import { Stack } from 'expo-router';

import { CheckInsScreen } from '@/features/settings';

export default function CheckInsRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Check-ins and quiet hours' }} />
      <CheckInsScreen />
    </>
  );
}
