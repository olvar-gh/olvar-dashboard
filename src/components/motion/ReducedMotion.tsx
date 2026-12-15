import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

const ReducedMotionOverride = createContext<boolean | undefined>(undefined);

export function ReducedMotionProvider({ reduced, children }: { reduced?: boolean; children: ReactNode }) {
  return <ReducedMotionOverride.Provider value={reduced}>{children}</ReducedMotionOverride.Provider>;
}

export function useReduceMotion(): boolean {
  const override = useContext(ReducedMotionOverride);
  const atLaunch = useReducedMotion();
  const [live, setLive] = useState(atLaunch);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((value) => {
        if (active) setLive(value);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setLive);
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);

  return override ?? live;
}
