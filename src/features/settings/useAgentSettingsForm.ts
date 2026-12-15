import { useState } from 'react';

import { useAgentSettings, useUpdateAgentSettings, type AgentSettingsPatch, type CheckInMode } from '@/data';

import { checkQuietHours, clockOf, quietHoursTogglePatch, type NotifyKey } from './agentSettings';
import { saveErrorMessage } from './model';

export type QuietEnd = 'from' | 'until';

export function useAgentSettingsForm() {
  const query = useAgentSettings();
  const update = useUpdateAgentSettings();
  const [error, setError] = useState<string | null>(null);
  const settings = query.data;

  const save = async (patch: AgentSettingsPatch): Promise<boolean> => {
    setError(null);
    try {
      await update.mutateAsync(patch);
      return true;
    } catch (err) {
      setError(saveErrorMessage(err));
      return false;
    }
  };

  const setMode = (mode: CheckInMode) => (settings && settings.check_in_mode !== mode ? save({ check_in_mode: mode }) : Promise.resolve(true));

  const setQuietHours = (on: boolean) => (settings ? save(quietHoursTogglePatch(settings, on)) : Promise.resolve(false));

  const setQuietTime = (end: QuietEnd, clock: string) => {
    if (!settings) return Promise.resolve(false);
    const from = end === 'from' ? clock : clockOf(settings.quiet_start);
    const until = end === 'until' ? clock : clockOf(settings.quiet_end);
    const check = checkQuietHours(from, until);
    if (!check.ok) {
      setError(check.error);
      return Promise.resolve(false);
    }
    return save(check.patch);
  };

  const setNotify = (key: NotifyKey, on: boolean) => save({ [key]: on });

  const setLockScreen = (on: boolean) => save({ show_on_lock_screen: on });

  return {
    settings,
    isPending: query.isPending,
    loadError: query.error && !settings ? saveErrorMessage(query.error) : null,
    retry: () => void query.refetch(),
    retrying: query.isFetching,
    setMode,
    setQuietHours,
    setQuietTime,
    setNotify,
    setLockScreen,
    error,
    clearError: () => setError(null),
    saving: update.isPending,
  };
}
