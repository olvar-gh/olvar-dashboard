import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AppProviders, RootNavigator, RouteErrorFallback } from '@/components/shell';
import { useAppFonts } from '@/theme';

export { RouteErrorFallback as ErrorBoundary } from '@/components/shell';

export const unstable_settings = { screenErrorBoundary: RouteErrorFallback };

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <RootNavigator />
    </AppProviders>
  );
}
