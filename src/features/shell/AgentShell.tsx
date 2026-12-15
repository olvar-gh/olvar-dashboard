import { Stack } from 'expo-router';

import { nativeStackOptions, sheetOptions } from '@/components/shell';
import { NotificationsHost } from '@/features/notifications';

import { iosPresentation, panelNames } from './panels';

const sheetPanels = panelNames.flatMap((name) => {
  const presentation = iosPresentation[name];
  return presentation.kind === 'sheet' ? [{ name, detents: presentation.detents }] : [];
});

export function AgentShell() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="chat" />
        {sheetPanels.map(({ name, detents }) => (
          <Stack.Screen key={name} name={name} options={sheetOptions(detents)} />
        ))}
        <Stack.Screen name="profile" options={{ ...nativeStackOptions, headerShown: true }} />
        <Stack.Screen name="settings" />
        <Stack.Screen
          name="calibrate"
          options={{
            ...nativeStackOptions,
            headerShown: true,
            title: 'Soil Calibration',
            presentation: 'formSheet',
            sheetGrabberVisible: true,
            sheetAllowedDetents: [0.75, 1],
          }}
        />
      </Stack>
      <NotificationsHost />
    </>
  );
}
