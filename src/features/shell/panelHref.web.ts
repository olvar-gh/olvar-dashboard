import type { Href } from 'expo-router';

import { PANEL_QUERY_KEY, type PanelName, type PanelOpenOptions } from './panels';

export function panelHref(panel: PanelName, options: PanelOpenOptions = {}): Href {
  return { pathname: '/', params: { ...options.params, [PANEL_QUERY_KEY]: panel } } as Href;
}
