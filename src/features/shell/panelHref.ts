import type { Href } from 'expo-router';

import type { PanelName, PanelOpenOptions } from './panels';

export function panelHref(panel: PanelName, options: PanelOpenOptions = {}): Href {
  return { pathname: `/${panel}`, params: { ...options.params } } as Href;
}
