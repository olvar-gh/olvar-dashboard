import { usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { confirmAlert } from '@/components/ui';

import { closeCalibration } from './useCalibrationWizard';

export const DISCARD_ALERT = {
  title: 'Discard calibration?',
  message: 'The readings you captured will be lost.',
  confirmLabel: 'Discard',
  destructive: true,
} as const;

export function useDismissGuard({ dirty, saving }: { dirty: boolean; saving: boolean }) {
  const [leaving, setLeaving] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  usePreventRemove((dirty || saving) && !leaving, ({ repeat }) => {
    if (saving) return;
    void confirmAlert(DISCARD_ALERT).then((discard) => {
      if (!discard) return;
      pending.current = repeat;
      setLeaving(true);
    });
  });

  useEffect(() => {
    if (!leaving) return;
    const action = pending.current ?? closeCalibration;
    pending.current = null;
    action();
  }, [leaving]);

  return {
    close: () => {
      if (!saving) closeCalibration();
    },
    leave: () => setLeaving(true),
  };
}
