import { Stack } from 'expo-router';

import { pushedStackOptions } from './stackOptions';

export type PushedStackProps = { title: string };

export function PushedStack({ title }: PushedStackProps) {
  return (
    <Stack screenOptions={pushedStackOptions}>
      <Stack.Screen name="index" options={{ title }} />
    </Stack>
  );
}
