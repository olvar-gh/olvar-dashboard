import { useEffect, useState } from 'react';

const FRAME_MS = 16;

export type SwapLayer<N, P> = { name: N; params: P };

export type PanelSwap<N, P> = {
  current: SwapLayer<N, P> | null;
  leaving: SwapLayer<N, P> | null;
  entering: boolean;
};

export function usePanelSwap<N, P>(name: N | null, params: P, fadeMs: number): PanelSwap<N, P> {
  const [state, setState] = useState<PanelSwap<N, P>>(() => ({
    current: name === null ? null : { name, params },
    leaving: null,
    entering: false,
  }));
  const { current } = state;

  if (name === null) {
    if (current !== null || state.leaving !== null) setState({ current: null, leaving: null, entering: false });
  } else if (current === null) {
    setState({ current: { name, params }, leaving: null, entering: false });
  } else if (current.name !== name) {
    setState({ current: { name, params }, leaving: current, entering: true });
  } else if (current.params !== params) {
    setState({ ...state, current: { name, params } });
  }

  useEffect(() => {
    if (!state.entering) return;
    const timer = setTimeout(() => setState((now) => (now.entering ? { ...now, entering: false } : now)), FRAME_MS);
    return () => clearTimeout(timer);
  }, [state.entering]);

  const { leaving } = state;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setState((now) => (now.leaving === leaving ? { ...now, leaving: null } : now)), FRAME_MS + fadeMs);
    return () => clearTimeout(timer);
  }, [leaving, fadeMs]);

  return state;
}
