import { useEffect, useEffectEvent } from 'react';

function browserHistory(): History | null {
  return typeof window === 'undefined' || !window.history || !window.location ? null : window.history;
}

export function pushPanelEntry(): boolean {
  const history = browserHistory();
  if (!history) return false;
  history.pushState(history.state, '', window.location.href);
  return true;
}

export function popPanelEntry(): boolean {
  const history = browserHistory();
  if (!history) return false;
  history.back();
  return true;
}

export function usePanelBackBridge(onBack: () => void): void {
  const handle = useEffectEvent(onBack);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const listener = () => handle();
    window.addEventListener('popstate', listener);
    return () => window.removeEventListener('popstate', listener);
  }, []);
}
