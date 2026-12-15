import { useAgentSettings, useCareOverview, usePlant, usePlantStatus } from '@/data';
import { useAgentPlant } from '@/features/shell';

import { profileView } from './model';

export function useProfile() {
  const agent = useAgentPlant();
  const plantQuery = usePlant();
  const status = usePlantStatus();
  const settings = useAgentSettings();
  const care = useCareOverview();
  const plant = plantQuery.data;
  const view = plant
    ? profileView({
        plant,
        moodKey: agent.moodKey,
        statusText: agent.status,
        paired: agent.paired,
        status: status.data,
        settings: settings.data,
        care: care.data,
      })
    : null;
  return {
    name: agent.name,
    view,
    isPending: agent.isLoading,
    loadFailed: !!plantQuery.error && !plantQuery.data,
    retry: () => void plantQuery.refetch(),
    careError: !!care.error && !care.data,
  };
}
