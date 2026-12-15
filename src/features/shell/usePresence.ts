import { useEffect, useRef, useState } from 'react';

const FRAME_MS = 16;

export type PresencePhase = 'entering' | 'shown' | 'exiting';

export type Presence<T> = { value: T | null; phase: PresencePhase };

export function usePresence<T>(value: T | null, exitMs: number): Presence<T> {
  const [state, setState] = useState<Presence<T>>(() => ({ value, phase: value === null ? 'exiting' : 'entering' }));
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (value !== null && (state.value !== value || state.phase === 'exiting')) {
    setState({ value, phase: state.value === null ? 'entering' : 'shown' });
  } else if (value === null && state.value !== null && state.phase !== 'exiting') {
    setState({ value: state.value, phase: 'exiting' });
  }

  useEffect(() => {
    if (state.phase !== 'entering') return;
    const timer = setTimeout(() => setState((current) => (current.phase === 'entering' ? { ...current, phase: 'shown' } : current)), FRAME_MS);
    return () => clearTimeout(timer);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== 'exiting' || state.value === null) return;
    exitTimer.current = setTimeout(() => setState({ value: null, phase: 'exiting' }), exitMs);
    return () => {
      if (exitTimer.current) clearTimeout(exitTimer.current);
    };
  }, [state.phase, state.value, exitMs]);

  return state;
}
