import { useGlobalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { usePanelHost } from './PanelHost';
import { clearedPanelParams, isPanelName, PANEL_QUERY_KEY, panelParamsFrom, type PanelControl, type PanelName, type PanelOpenOptions } from './panels';
import { popPanelEntry, pushPanelEntry } from './panelHistory';

export { panelHref } from './panelHref';

export function usePanel(): PanelControl {
  const router = useRouter();
  const query = useGlobalSearchParams();
  const host = usePanelHost();
  const raw = query[PANEL_QUERY_KEY];
  const current = isPanelName(raw) ? raw : null;
  const params = useMemo(() => panelParamsFrom(current, query), [current, query]);
  return useMemo(() => {
    const open = (panel: PanelName, options: PanelOpenOptions = {}) => {
      host?.setAnchor(options.anchor ?? null);
      if (!current && typeof document !== 'undefined') host?.rememberFocus(document.activeElement);
      router.setParams({ ...clearedPanelParams(), ...options.params, [PANEL_QUERY_KEY]: panel });
      if (!current && host && pushPanelEntry()) host.markPushed();
    };
    const close = () => {
      if (host?.takePushed() && popPanelEntry()) return;
      router.setParams(clearedPanelParams());
    };
    return { current, params, open, close };
  }, [current, params, router, host]);
}
