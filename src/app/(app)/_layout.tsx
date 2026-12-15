import { Redirect, useGlobalSearchParams, usePathname } from 'expo-router';

import { hrefs, signInReturnPath } from '@/components/shell';
import { usePlant, useSession } from '@/data';
import { NoPlantScreen } from '@/features/onboarding';
import { AgentShell } from '@/features/shell/AgentShell';

export const unstable_settings = { anchor: 'index' };

export default function AppLayout() {
  const { session, isLoading } = useSession();
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const plant = usePlant();
  if (isLoading) return null;
  if (!session) {
    const next = signInReturnPath(pathname, params);
    return <Redirect href={{ pathname: hrefs.signIn, params: next ? { next } : {} }} />;
  }
  if (plant.data === null) return <NoPlantScreen />;
  return <AgentShell />;
}
